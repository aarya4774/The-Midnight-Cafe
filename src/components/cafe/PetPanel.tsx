import { useState } from 'react';
import { Cat, Heart, Moon, Sparkles, Utensils, X } from 'lucide-react';
import { PET_ACCESSORIES, PET_BREEDS } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { PetAccessory, PetAction, PetBreed, VirtualPetState } from '../../types/cafe';

interface PetPanelProps {
  open: boolean;
  pet: VirtualPetState | null;
  onClose: () => void;
  onAdoptOrUpdate: (params: {
    name: string;
    breed: PetBreed;
    accessory: PetAccessory;
    bedStyle: string;
  }) => Promise<void>;
  onAction: (action: PetAction) => Promise<void>;
}

const BED_STYLES = [
  { id: 'crimson_cushion', label: 'Velvet Crimson Cushion' },
  { id: 'wicker_basket', label: 'Braided Wicker Basket' },
  { id: 'cloud_pillow', label: 'Cream Cloud Bed' },
];

export function PetPanel({ open, pet, onClose, onAdoptOrUpdate, onAction }: PetPanelProps) {
  const [name, setName] = useState(pet?.name ?? 'Mochi');
  const [breed, setBreed] = useState<PetBreed>(pet?.breed ?? 'ginger_tabby');
  const [accessory, setAccessory] = useState<PetAccessory>(pet?.accessory ?? 'red_ribbon');
  const [bedStyle, setBedStyle] = useState(pet?.bedStyle ?? 'crimson_cushion');
  const [editing, setEditing] = useState(!pet);

  if (!open) return null;

  const breedMeta = PET_BREEDS.find((b) => b.id === (pet?.breed ?? breed)) ?? PET_BREEDS[0];
  const accMeta = PET_ACCESSORIES.find((a) => a.id === (pet?.accessory ?? accessory));

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="cafe-panel w-full max-w-lg rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#543426] bg-[#1a0f0c]">
          <div className="flex items-center gap-2">
            <Cat className="w-5 h-5 text-[#f2a65a]" />
            <div>
              <h3 className="font-pixel text-xs text-[#f5e8da]">Shared Café Companion</h3>
              <p className="text-[11px] text-[#b89b82]">Care for your café kitty together in real time</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#d9b99b] hover:bg-[#3a231a] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {pet && !editing ? (
            <>
              {/* Pet Portrait & Mood */}
              <div className="rounded-2xl bg-[#180f0b] border border-[#4b2e21] p-4 flex items-center gap-4">
                <div
                  style={{ backgroundColor: breedMeta.furColor, borderColor: breedMeta.accentColor }}
                  className="w-16 h-16 rounded-2xl border-4 flex flex-col items-center justify-center text-3xl shadow-inner shrink-0"
                >
                  <span>🐱</span>
                  <span className="text-xs -mt-2">{accMeta?.emoji !== '✨' ? accMeta?.emoji : ''}</span>
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-base text-[#f5e8da]">{pet.name}</h4>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-[#ffd875] capitalize">
                      Mood: {pet.mood}
                    </span>
                  </div>
                  <p className="text-xs text-[#c4a78e]">
                    {breedMeta.label} · {accMeta?.label ?? 'No Accessory'}
                  </p>
                </div>
              </div>

              {/* Needs Meters */}
              <div className="space-y-2.5 text-xs">
                {[
                  { label: 'Hunger', val: pet.hunger, color: '#f2a65a' },
                  { label: 'Happiness', val: pet.happiness, color: '#e57c85' },
                  { label: 'Energy', val: pet.energy, color: '#7eb088' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="flex justify-between text-[#d9b99b] mb-1">
                      <span>{stat.label}</span>
                      <span>{stat.val}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#180f0b] border border-[#4b2e21] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${stat.val}%`, backgroundColor: stat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Care Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { action: 'feed' as PetAction, label: 'Feed', icon: Utensils },
                  { action: 'play' as PetAction, label: 'Play', icon: Sparkles },
                  { action: 'pet' as PetAction, label: 'Pet', icon: Heart },
                  { action: 'sleep' as PetAction, label: 'Nap', icon: Moon },
                ].map(({ action, label, icon: Icon }) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => {
                      soundManager.playChime();
                      void onAction(action);
                    }}
                    className="py-2.5 rounded-xl bg-[#2a1912] hover:bg-[#3d251b] border border-[#543426] hover:border-[#f2a65a] text-xs text-[#f5e8da] font-semibold flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#f2a65a]" />
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setEditing(true)}
                className="w-full py-2 rounded-xl bg-[#180f0b] border border-[#4b2e21] text-xs text-[#d6bba2] hover:text-[#f5e8da] cursor-pointer"
              >
                Customize Collar, Breed or Bed
              </button>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onAdoptOrUpdate({ name, breed, accessory, bedStyle });
                soundManager.playGameWin();
                setEditing(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Pet Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#d9b99b] mb-1.5">Breed</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PET_BREEDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBreed(b.id)}
                      className={`p-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${
                        breed === b.id
                          ? 'bg-[#3a231a] border-[#ffd875] text-[#ffd875]'
                          : 'bg-[#180f0b] border-[#4b2e21] text-[#d9b99b]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: b.furColor }} />
                      <span className="truncate">{b.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#d9b99b] mb-1.5">Accessory</label>
                <div className="flex flex-wrap gap-1.5">
                  {PET_ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setAccessory(acc.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        accessory === acc.id
                          ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                          : 'bg-[#180f0b] border-[#4b2e21] text-[#d9b99b]'
                      }`}
                    >
                      {acc.emoji} {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#d9b99b] mb-1.5">Fireside Bed Style</label>
                <select
                  value={bedStyle}
                  onChange={(e) => setBedStyle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
                >
                  {BED_STYLES.map((bs) => (
                    <option key={bs.id} value={bs.id}>
                      {bs.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                {pet && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#24150f] border border-[#4b2e21] text-xs text-[#d9b99b] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button type="submit" className="flex-1 cafe-btn-primary rounded-xl py-2.5 text-xs font-pixel">
                  {pet ? 'Save Pet Style' : 'Adopt Café Kitty 🐱'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
