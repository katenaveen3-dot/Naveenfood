import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface MatchCandidate {
  id: string;
  name: string;
  type: 'NGO' | 'Orphanage' | 'Community Kitchen' | 'Animal Shelter';
  capacityMeals: number;
  dietaryFocus: string[];
  distanceKm: number;
  availability: string;
  acceptsAnimalFeed?: boolean;
}

function computeRuleBasedMatches(
  donation: {
    foodName: string;
    category: string;
    dietaryType: string;
    servings: number;
    storageCondition: string;
    isAnimalSuitable: boolean;
    deadlineTime: string;
  },
  candidates: MatchCandidate[]
) {
  let remainingServings = Math.max(1, Number(donation.servings) || 1);
  const scored = candidates
    .filter((c) => {
      if (c.type === 'Animal Shelter') {
        return donation.isAnimalSuitable || donation.category === 'Animal-Safe Surplus';
      }
      if (donation.category === 'Animal-Safe Surplus') {
        return false;
      }
      const acceptsDiet =
        c.dietaryFocus.includes('Any') ||
        c.dietaryFocus.includes(donation.dietaryType) ||
        (donation.dietaryType === 'Vegan' && c.dietaryFocus.includes('Vegetarian'));
      return acceptsDiet;
    })
    .map((c) => {
      const distanceScore = Math.max(10, 45 - c.distanceKm * 6);
      const capacityFit = Math.min(30, Math.round((Math.min(c.capacityMeals, remainingServings) / Math.max(1, c.capacityMeals)) * 30));
      const dietBonus = c.dietaryFocus.includes(donation.dietaryType) ? 15 : 10;
      const urgencyBonus = donation.storageCondition.includes('Hot Held') ? 10 : 6;
      const matchPercentage = Math.min(99, Math.max(58, Math.round(distanceScore + capacityFit + dietBonus + urgencyBonus)));
      return { candidate: c, matchPercentage };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  return scored.slice(0, 4).map(({ candidate, matchPercentage }) => {
    const allocatedMeals = Math.min(candidate.capacityMeals, Math.max(1, remainingServings));
    remainingServings = Math.max(0, remainingServings - allocatedMeals);
    return {
      receiverId: candidate.id,
      receiverName: candidate.name,
      receiverType: candidate.type,
      matchPercentage,
      distanceKm: candidate.distanceKm,
      requiredQuantityMeals: candidate.capacityMeals,
      allocatedMeals,
      availability: candidate.availability,
      reason: `Matches ${donation.dietaryType} ${donation.category} within ${candidate.distanceKm} km; ${candidate.type} can absorb ${allocatedMeals} of ${donation.servings} servings before ${donation.deadlineTime}.`,
    };
  });
}

app.get('/api/health', (_req, res) => {
  const ai = getGeminiClient();
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  res.json({
    ok: true,
    geminiConfigured: Boolean(ai),
    whatsappConfigured,
  });
});

app.post('/api/ai/match-food', async (req, res) => {
  try {
    const { donation, candidates } = req.body as {
      donation?: {
        foodName: string;
        category: string;
        dietaryType: string;
        servings: number;
        storageCondition: string;
        deadlineTime: string;
        safetyChecked: boolean;
        isAnimalSuitable: boolean;
        areaLabel: string;
      };
      candidates?: MatchCandidate[];
    };

    if (!donation || !Array.isArray(candidates)) {
      return res.status(400).json({ error: 'Missing donation payload or receiver candidates.' });
    }

    // Hard food-safety gate: never evaluate or match listings that failed safety checks
    if (!donation.safetyChecked) {
      return res.status(400).json({
        error: 'Food safety eligibility verification is required before AI matching can run. FoodLoop never uses AI predictions to bypass food safety checks.',
      });
    }

    const deadlineMs = Date.parse(donation.deadlineTime);
    if (!Number.isNaN(deadlineMs) && deadlineMs < Date.now()) {
      return res.status(400).json({
        error: 'This listing has passed its recommended consumption deadline and is ineligible for matching.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      const recommendations = computeRuleBasedMatches(donation, candidates);
      return res.json({
        engine: 'Transparent Rule-Based Engine',
        aiPowered: false,
        safetyNotice: 'Matched strictly from food-safety verified listings. AI cannot override expiry or safety checks.',
        recommendations,
      });
    }

    const prompt = [
      'You are the FoodLoop Smart Food Matching Engine.',
      'Your ONLY job is to rank and allocate safe, already-verified surplus food to eligible nearby receivers.',
      'Never modify food safety deadlines or claim unsafe food is safe.',
      `Donation: ${JSON.stringify(donation)}`,
      `Eligible Receivers: ${JSON.stringify(candidates)}`,
      'Return top 3 to 4 recommended receiver matches. Split servings intelligently across multiple NGOs/orphanages/kitchens if servings exceed a single receiver capacity. Only recommend Animal Shelters if isAnimalSuitable is true or category is Animal-Safe Surplus.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  receiverId: { type: 'string' },
                  receiverName: { type: 'string' },
                  receiverType: { type: 'string' },
                  matchPercentage: { type: 'integer' },
                  distanceKm: { type: 'number' },
                  requiredQuantityMeals: { type: 'integer' },
                  allocatedMeals: { type: 'integer' },
                  availability: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: [
                  'receiverId',
                  'receiverName',
                  'receiverType',
                  'matchPercentage',
                  'distanceKm',
                  'requiredQuantityMeals',
                  'allocatedMeals',
                  'availability',
                  'reason',
                ],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"recommendations":[]}';
    const parsed = JSON.parse(raw) as { recommendations: unknown[] };

    return res.json({
      engine: 'Gemini AI Smart Matching (gemini-4-hydrogen)',
      aiPowered: true,
      safetyNotice: 'Matched strictly from food-safety verified listings. AI cannot override expiry or safety checks.',
      recommendations: parsed.recommendations || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to run smart food matching';
    console.error('AI match-food error:', err);
    return res.status(502).json({ error: `AI matching service error: ${message}` });
  }
});

app.post('/api/ai/waste-prediction', async (req, res) => {
  try {
    const { restaurantName, history } = req.body as {
      restaurantName?: string;
      history?: Array<{ day: string; surplusKg: number; mealsDonated: number; topCategory: string }>;
    };

    if (!restaurantName || !Array.isArray(history) || history.length === 0) {
      return res.status(400).json({ error: 'Recorded surplus history is required.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      const avgKg = Math.round((history.reduce((sum, h) => sum + h.surplusKg, 0) / history.length) * 10) / 10;
      const weekendAvg = Math.round(
        (history
          .filter((h) => h.day === 'Sat' || h.day === 'Sun' || h.day === 'Fri')
          .reduce((s, h) => s + h.surplusKg, 0) /
          Math.max(1, history.filter((h) => h.day === 'Sat' || h.day === 'Sun' || h.day === 'Fri').length)) *
          10
      ) / 10;
      const categoryCounts: Record<string, number> = {};
      history.forEach((h) => {
        categoryCounts[h.topCategory] = (categoryCounts[h.topCategory] || 0) + 1;
      });
      const topWastedCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Cooked Meals';

      return res.json({
        engine: 'Statistical Trend Estimator (Demo Mode)',
        aiPowered: false,
        estimatedNextWeekKg: Math.round(avgKg * 7),
        estimatedWeekendSurplusKg: Math.round(weekendAvg * 3),
        topWastedCategory,
        recommendations: [
          `Estimated pattern: ${restaurantName} averages ${weekendAvg} kg surplus/day from Friday to Sunday vs ${avgKg} kg overall. Consider reducing weekend batch prep by 12% and scheduling an automatic Saturday 9:00 PM NGO pickup.`,
          `Top surplus category is ${topWastedCategory}. Pre-portioning into 20-meal insulated trays speeds up volunteer rescue dispatch.`,
        ],
      });
    }

    const prompt = [
      `Analyze recorded food surplus history for restaurant "${restaurantName}".`,
      `History data: ${JSON.stringify(history)}`,
      'Provide estimated surplus forecasts (explicitly framed as estimates based on recorded data) and 2-3 actionable waste-reduction & donation scheduling recommendations.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            estimatedNextWeekKg: { type: 'number' },
            estimatedWeekendSurplusKg: { type: 'number' },
            topWastedCategory: { type: 'string' },
            recommendations: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['estimatedNextWeekKg', 'estimatedWeekendSurplusKg', 'topWastedCategory', 'recommendations'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json({
      engine: 'Gemini AI Surplus Forecast (gemini-4-hydrogen)',
      aiPowered: true,
      ...parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Waste prediction failed';
    console.error('AI waste-prediction error:', err);
    return res.status(502).json({ error: `AI prediction error: ${message}` });
  }
});

// Integration-ready WhatsApp Business Cloud API parser
app.post('/api/whatsapp/parse', (req, res) => {
  const { message, state } = req.body as {
    message?: string;
    state?: {
      step: number;
      foodName?: string;
      servings?: number;
      prepTime?: string;
      areaLabel?: string;
      deadlineTime?: string;
    };
  };

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message text is required.' });
  }

  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );

  const text = message.trim();
  const current = state || { step: 0 };

  if (current.step === 0) {
    const qtyMatch = text.match(/(\d+)/);
    const servings = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : undefined;
    return res.json({
      whatsappConfigured,
      reply: servings
        ? `Got it — ${servings} food packets noted. What is the food name and dietary type (e.g., "Vegetable Biryani - Vegetarian")?`
        : 'Welcome to FoodLoop WhatsApp Rescue! Please tell us the food name and number of servings (e.g., "20 extra Veg Biryani packets").',
      nextState: { step: 1, servings: servings || 20 },
      completed: false,
    });
  }

  if (current.step === 1) {
    return res.json({
      whatsappConfigured,
      reply: `Saved "${text}". When was this food prepared (e.g., "Today 6:30 PM")?`,
      nextState: { ...current, step: 2, foodName: text.slice(0, 100) },
      completed: false,
    });
  }

  if (current.step === 2) {
    return res.json({
      whatsappConfigured,
      reply: 'Thank you. What is the pickup neighborhood/address and recommended consumption deadline (e.g., "Indiranagar 12th Main, pickup before 10:30 PM")?',
      nextState: { ...current, step: 3, prepTime: text.slice(0, 60) },
      completed: false,
    });
  }

  const draftDonation = {
    foodName: current.foodName || 'Surplus Meal Packets',
    servings: current.servings || 20,
    prepTime: current.prepTime || 'Prepared Today',
    areaLabel: text.slice(0, 120),
    deadlineTime: new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 16),
  };

  return res.json({
    whatsappConfigured,
    reply: `Ready to publish! Draft created for ${draftDonation.servings} servings of "${draftDonation.foodName}" at ${draftDonation.areaLabel}. Confirm below to publish to FoodLoop.`,
    nextState: { ...current, step: 4, areaLabel: draftDonation.areaLabel, deadlineTime: draftDonation.deadlineTime },
    draftDonation,
    completed: true,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodLoop server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
