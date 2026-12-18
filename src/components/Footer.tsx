import { useState } from 'react';
import { X } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';

type PolicyKey = 'about' | 'contact' | 'faq' | 'safety' | 'privacy' | 'terms' | null;

const POLICY_CONTENT: Record<Exclude<PolicyKey, null>, { title: string; body: string }> = {
  about: {
    title: 'About FoodLoop',
    body: 'FoodLoop connects surplus food from restaurants, households, and events with verified NGOs, community kitchens, community fridges, volunteer couriers, and animal shelters. One Meal Shared. One Life Touched. Zero Food Wasted.',
  },
  contact: {
    title: 'Contact FoodLoop',
    body: 'Reach our city operations desk at hello@foodloop.org or report urgent safety updates inside any listing using the Report button.',
  },
  faq: {
    title: 'Frequently Asked Questions',
    body: 'Who can donate? Restaurants, caterers, event organizers, and households with sealed or freshly prepared food. How are receivers verified? NGOs and food businesses are reviewed by platform administrators before receiving a verified badge. Can individuals request food privately? Yes — our Dignified Anonymous Request mode masks your identity publicly.',
  },
  safety: {
    title: 'Food Safety Standards',
    body: 'Every FoodLoop listing requires donor confirmation of preparation time, holding temperature, allergens, and consumption deadline. FoodLoop never uses AI predictions to extend shelf-life deadlines or declare unsafe food edible. Expired items are automatically locked from matching.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Personal contact details (email, phone number, and exact street address) are stored in an isolated private profile document accessible only to you and platform administrators. Anonymous food requests display only "Anonymous Neighbor" to protect dignity.',
  },
  terms: {
    title: 'Terms & Conditions',
    body: 'Donors affirm all shared food meets local hygiene and temperature guidelines at the time of handoff. Delivery verification requires confirmation by the receiving organization or authorized recipient.',
  },
};

export function Footer() {
  const { setRoute } = useFoodLoop();
  const [modalKey, setModalKey] = useState<PolicyKey>(null);

  return (
    <footer className="no-print bg-[#202A25] text-white/85 border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-xl font-bold text-white">FoodLoop</p>
            <p className="text-sm text-white/70 mt-3 leading-relaxed">
              Share More. Waste Less. Feed Everyone.
            </p>
            <p className="text-xs text-white/55 mt-2">
              One Meal Shared. One Life Touched. Zero Food Wasted.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-white mb-3">Platform</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => setRoute('explore')} className="hover:text-white">
                  Explore Surplus Food
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('donate')} className="hover:text-white">
                  Donate Food
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('map')} className="hover:text-white">
                  Live Food Sharing Map
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('fridges')} className="hover:text-white">
                  Community Fridges
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white mb-3">Programs</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => setRoute('events')} className="hover:text-white">
                  Event Food Rescue
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('animals')} className="hover:text-white">
                  Animal Shelter Sharing
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('tracker')} className="hover:text-white">
                  Live Rescue Tracker
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setRoute('whatsapp')} className="hover:text-white">
                  WhatsApp Rescue Bot
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white mb-3">Trust & Governance</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => setModalKey('about')} className="hover:text-white">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setModalKey('safety')} className="hover:text-white">
                  Food Safety
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setModalKey('faq')} className="hover:text-white">
                  FAQs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setModalKey('privacy')} className="hover:text-white">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setModalKey('terms')} className="hover:text-white">
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setModalKey('contact')} className="hover:text-white">
                  Contact
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/55">
          <p>© {new Date().getFullYear()} FoodLoop. Don't Waste Food. Create Hope.</p>
          <p>Sample data and testimonials are labeled as demonstration content.</p>
        </div>
      </div>

      {modalKey && (
        <div className="fixed inset-0 z-[9000] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white text-[#202A25] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">{POLICY_CONTENT[modalKey].title}</h3>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="p-1 text-[#202A25]/50 hover:text-[#202A25]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#202A25]/80 leading-relaxed">
              {POLICY_CONTENT[modalKey].body}
            </p>
          </div>
        </div>
      )}
    </footer>
  );
}
