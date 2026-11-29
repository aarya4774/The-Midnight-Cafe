import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Coffee, Send, Clock, Utensils } from 'lucide-react';
import { DRINKS_CATALOG, type DrinkCatalogItem, type MenuCategory } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { DrinkCustomization, DrinkOrder, DrinkType, UserProfile } from '../../types/cafe';

interface DrinkMenuModalProps {
  open: boolean;
  me: UserProfile;
  partner: UserProfile | null;
  recentDrinks: DrinkOrder[];
  onClose: () => void;
  onOrderDrink: (params: {
    drinkType: DrinkType;
    recipientId: string;
    note?: string;
    customization?: DrinkCustomization;
  }) => Promise<void>;
}

function MenuItemIllustration({ item }: { item: DrinkCatalogItem }) {
  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-11 h-11 pixelated">
        {item.isPastry ? (
          <>
            <rect x="4" y="16" width="16" height="3" rx="1" fill={item.cupColor} />
            {item.id === 'butter_croissant' ? (
              <>
                <rect x="6" y="11" width="12" height="5" rx="2" fill={item.liquidColor} />
                <rect x="8" y="9" width="8" height="3" rx="1" fill={item.foamColor} />
              </>
            ) : item.id === 'cinnamon_roll' ? (
              <>
                <rect x="7" y="9" width="10" height="7" rx="2" fill={item.liquidColor} />
                <rect x="9" y="11" width="6" height="3" fill={item.foamColor} />
              </>
            ) : (
              <>
                <rect x="7" y="9" width="10" height="7" fill={item.liquidColor} />
                <rect x="7" y="12" width="10" height="2" fill={item.foamColor} />
                <rect x="10" y="6" width="4" height="3" fill={item.accentColor} />
              </>
            )}
          </>
        ) : item.isIced ? (
          <>
            <rect x="7" y="6" width="10" height="14" rx="1" fill={item.cupColor} />
            <rect x="8" y="9" width="8" height="10" fill={item.liquidColor} />
            <rect x="8" y="7" width="8" height="3" fill={item.foamColor} />
            <rect x="13" y="2" width="1.5" height="9" fill="#f5e8da" />
            <rect x="9" y="10" width="2" height="2" fill="#e5f4ff" opacity="0.7" />
          </>
        ) : (
          <>
            <rect x="6" y="8" width="11" height="11" rx="1" fill={item.cupColor} />
            <rect x="17" y="10" width="3" height="5" fill="none" stroke={item.cupColor} strokeWidth="1.5" />
            <rect x="7" y="9" width="9" height="2.5" fill={item.foamColor} />
            <rect x="7" y="11" width="9" height="6" fill={item.liquidColor} />
            <rect x="5" y="19" width="13" height="2" fill={item.accentColor} />
          </>
        )}
      </svg>
    </div>
  );
}

const CATEGORIES: Array<{ id: 'all' | MenuCategory; label: string }> = [
  { id: 'all', label: 'All Menu (14)' },
  { id: 'hot', label: 'Hot Drinks' },
  { id: 'cold', label: 'Cold & Sweet' },
  { id: 'pastry', label: 'Pastries' },
];

export function DrinkMenuModal({
  open,
  me,
  partner,
  recentDrinks,
  onClose,
  onOrderDrink,
}: DrinkMenuModalProps) {
  const [category, setCategory] = useState<'all' | MenuCategory>('all');
  const [selectedItem, setSelectedItem] = useState<DrinkCatalogItem>(DRINKS_CATALOG[0]);
  const [recipientMode, setRecipientMode] = useState<'self' | 'partner'>('self');
  const [note, setNote] = useState('');
  const [size, setSize] = useState<DrinkCustomization['size']>('regular');
  const [milk, setMilk] = useState<DrinkCustomization['milk']>('whole');
  const [sweetness, setSweetness] = useState<DrinkCustomization['sweetness']>('classic');
  const [topping, setTopping] = useState<DrinkCustomization['topping']>('none');
  const [submitting, setSubmitting] = useState(false);

  const filteredMenu =
    category === 'all' ? DRINKS_CATALOG : DRINKS_CATALOG.filter((item) => item.category === category);

  const handlePlaceOrder = async () => {
    soundManager.unlockAndStart();
    soundManager.playDrinkPreparation();
    const targetId = recipientMode === 'partner' && partner ? partner.id : me.id;
    setSubmitting(true);
    try {
      await onOrderDrink({
        drinkType: selectedItem.id,
        recipientId: targetId,
        note: note.trim() || undefined,
        customization: selectedItem.isPastry ? undefined : { size, milk, sweetness, topping },
      });
      setNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="drink-menu-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={onClose}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 bg-[#050814]/78 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto cafe-panel rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
                  <Coffee className="w-5 h-5 text-[#f2a65a]" />
                </div>
                <div>
                  <h2 className="font-pixel text-sm text-[#f5e8da]">Midnight Café Menu</h2>
                  <p className="text-xs text-[#d9b99b]">
                    Place an order & sit at any table — the barista will bring it straight to you!
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#3a231a] text-[#d9b99b]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-pixel border transition ${
                    category === cat.id
                      ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c]'
                      : 'bg-[#1a100c] border-[#543426] text-[#ebd7c3] hover:border-[#8c5c44]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Expanded Menu Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 h-[260px] overflow-y-auto pr-1">
              {filteredMenu.map((item) => {
                const selected = selectedItem.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedItem(item);
                    }}
                    className={`text-left rounded-xl p-3 border transition flex items-center gap-3 h-[80px] ${
                      selected
                        ? 'bg-[#3d251b] border-[#f2a65a] shadow-md'
                        : 'bg-[#1a100c] border-[#4e2f22] hover:border-[#8c5c44]'
                    }`}
                  >
                    <MenuItemIllustration item={item} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-[#f5e8da] truncate">{item.name}</p>
                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#261712] text-[10px] font-pixel text-[#f2a65a]">
                          <Clock className="w-2.5 h-2.5" />
                          {item.prepSeconds}s
                        </span>
                      </div>
                      <p className="text-[11px] text-[#d9b99b] line-clamp-2 mt-0.5">{item.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Recipient & Table Service Info */}
            <div className="rounded-xl bg-[#180f0b] border border-[#543426] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#d9b99b]">Order for:</span>
                <button
                  type="button"
                  onClick={() => setRecipientMode('self')}
                  className={`px-3 py-1 rounded-lg text-xs font-pixel border ${
                    recipientMode === 'self'
                      ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c]'
                      : 'bg-[#261712] border-[#543426] text-[#ebd7c3]'
                  }`}
                >
                  Myself ({me.displayName})
                </button>
                <button
                  type="button"
                  disabled={!partner}
                  onClick={() => setRecipientMode('partner')}
                  className={`px-3 py-1 rounded-lg text-xs font-pixel border disabled:opacity-45 ${
                    recipientMode === 'partner'
                      ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c]'
                      : 'bg-[#261712] border-[#543426] text-[#ebd7c3]'
                  }`}
                >
                  {partner ? `Send to ${partner.displayName}` : 'Partner (Not joined yet)'}
                </button>
              </div>

              {!selectedItem.isPastry && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value as DrinkCustomization['size'])}
                    className="rounded-lg bg-[#120b08] border border-[#543426] px-2 py-1.5 text-[11px] text-[#f5e8da]"
                    aria-label="Cup Size"
                  >
                    <option value="regular">Size: Regular</option>
                    <option value="large">Size: Large</option>
                  </select>
                  <select
                    value={milk}
                    onChange={(e) => setMilk(e.target.value as DrinkCustomization['milk'])}
                    className="rounded-lg bg-[#120b08] border border-[#543426] px-2 py-1.5 text-[11px] text-[#f5e8da]"
                    aria-label="Milk Option"
                  >
                    <option value="whole">Whole Milk</option>
                    <option value="oat">Oat Milk</option>
                    <option value="almond">Almond Milk</option>
                  </select>
                  <select
                    value={sweetness}
                    onChange={(e) => setSweetness(e.target.value as DrinkCustomization['sweetness'])}
                    className="rounded-lg bg-[#120b08] border border-[#543426] px-2 py-1.5 text-[11px] text-[#f5e8da]"
                    aria-label="Sweetness"
                  >
                    <option value="unsweetened">Unsweetened</option>
                    <option value="classic">Classic Sweet</option>
                    <option value="extra">Extra Sweet</option>
                  </select>
                  <select
                    value={topping}
                    onChange={(e) => setTopping(e.target.value as DrinkCustomization['topping'])}
                    className="rounded-lg bg-[#120b08] border border-[#543426] px-2 py-1.5 text-[11px] text-[#f5e8da]"
                    aria-label="Topping"
                  >
                    <option value="none">No Topping</option>
                    <option value="cinnamon">Cinnamon Dust</option>
                    <option value="whipped_cream">Whipped Cream</option>
                    <option value="cocoa">Cocoa Flakes</option>
                  </select>
                </div>
              )}

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={90}
                placeholder="Optional order note (e.g. Meet me at the window table ♡)"
                className="w-full rounded-lg bg-[#120b08] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
              />

              <p className="text-[11px] text-[#f2a65a] flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 shrink-0" />
                Table Service: Takes {selectedItem.prepSeconds}s to prepare, and the barista delivers it only once seated at a table.
              </p>
            </div>

            {/* Recent Order Tickets */}
            {recentDrinks.length > 0 && (
              <div className="rounded-xl bg-[#150d0a] border border-[#4e2f22] p-3 space-y-1.5 max-h-28 overflow-y-auto">
                <p className="font-pixel text-[10px] text-[#d9b99b] uppercase">Tonight’s Orders</p>
                {recentDrinks.slice(0, 4).map((ord) => {
                  const def = DRINKS_CATALOG.find((d) => d.id === ord.drinkType);
                  const orderedTime = new Date(ord.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                  const who = ord.recipientId === me.id ? me.displayName : partner?.displayName ?? 'Partner';
                  return (
                    <div key={ord.id} className="flex items-center justify-between text-[11px] text-[#ebd7c3]">
                      <span className="truncate">
                        <strong>{def?.name ?? ord.drinkType}</strong> for {who} ({orderedTime})
                      </span>
                      <span className="shrink-0 font-pixel text-[9px] px-1.5 py-0.5 rounded bg-[#2a1913] text-[#f2a65a]">
                        {ord.status === 'finished'
                          ? 'Finished ♡'
                          : ord.status === 'served'
                            ? 'Served'
                            : ord.status === 'delivering'
                              ? 'On the way'
                              : ord.status === 'ready_for_table'
                                ? 'Sit to receive'
                                : 'Preparing'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} className="cafe-btn rounded-lg px-3.5 py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-2 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Placing Order...' : `Place Order (${selectedItem.prepSeconds}s)`}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
