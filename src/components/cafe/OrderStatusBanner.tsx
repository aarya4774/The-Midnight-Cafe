import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Coffee, Sparkles } from 'lucide-react';
import { DRINKS_CATALOG } from '../../data/catalog';
import type { DrinkOrder, UserProfile } from '../../types/cafe';

interface OrderStatusBannerProps {
  orders: DrinkOrder[];
  me: UserProfile;
  partner: UserProfile | null;
  onConsumeOrder: (order: DrinkOrder) => void;
}

export function OrderStatusBanner({ orders, me, partner, onConsumeOrder }: OrderStatusBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeOrders = orders.filter((o) => o.status !== 'served' && o.status !== 'finished').slice(0, 2);
  const myServedOrder = orders.find((o) => o.status === 'served' && o.recipientId === me.id && (o.sipsRemaining ?? 3) > 0);

  useEffect(() => {
    if (activeOrders.length === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [activeOrders.length]);

  if (activeOrders.length === 0 && !myServedOrder) return null;

  return (
    <div className="pointer-events-none fixed top-16 left-3 z-20 flex flex-col gap-2 max-w-xs sm:max-w-sm">
      <AnimatePresence>
        {activeOrders.map((ord) => {
          const itemDef = DRINKS_CATALOG.find((d) => d.id === ord.drinkType);
          const recipientName = ord.recipientId === me.id ? 'You' : partner?.displayName ?? 'Partner';
          const readyMs = new Date(ord.readyAt).getTime();
          const remainingSec = Math.max(0, Math.ceil((readyMs - nowMs) / 1000));
          const orderedAtStr = new Date(ord.createdAt).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          const progressPct =
            ord.status === 'preparing'
              ? Math.min(100, Math.max(8, ((ord.prepSeconds * 1000 - (readyMs - nowMs)) / (ord.prepSeconds * 1000)) * 100))
              : 100;

          return (
            <motion.div
              key={ord.id}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="pointer-events-auto cafe-panel rounded-xl px-3.5 py-2.5 border-[#f2a65a]/75 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#f5e8da] flex items-center gap-1.5 truncate">
                  {ord.status === 'delivering' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#f2a65a] shrink-0" />
                  ) : (
                    <Coffee className="w-3.5 h-3.5 text-[#f2a65a] shrink-0" />
                  )}
                  {itemDef?.name ?? ord.drinkType}
                </span>
                <span className="text-[10px] text-[#d9b99b] shrink-0">Ordered {orderedAtStr}</span>
              </div>

              <p className="text-[11px] text-[#ebd7c3]">
                {ord.status === 'preparing' && (
                  <span className="inline-flex items-center gap-1 text-[#f2a65a]">
                    <Clock className="w-3 h-3" />
                    Preparing for {recipientName} • {remainingSec}s left
                  </span>
                )}
                {ord.status === 'ready_for_table' && (
                  <span className="text-[#ffd875] font-medium">
                    Ready for {recipientName}! Sit at any table for barista service.
                  </span>
                )}
                {ord.status === 'delivering' && (
                  <span className="text-[#a5d6af] font-medium">
                    Barista is bringing it to {recipientName}’s table...
                  </span>
                )}
              </p>

              <div className="h-1.5 w-full rounded-full bg-[#241510] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    ord.status === 'ready_for_table'
                      ? 'bg-[#ffd875]'
                      : ord.status === 'delivering'
                        ? 'bg-[#7eb088]'
                        : 'bg-[#e08e45]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </motion.div>
          );
        })}

        {myServedOrder && (
          <motion.div
            key={`enjoy-${myServedOrder.id}`}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            className="pointer-events-auto cafe-panel rounded-xl px-3.5 py-2.5 border-[#7eb088]/75 space-y-2"
          >
            {(() => {
              const def = DRINKS_CATALOG.find((d) => d.id === myServedOrder.drinkType);
              const left = myServedOrder.sipsRemaining ?? 3;
              const verb = def?.isPastry ? 'Take a Bite' : def?.isIced ? 'Sip Straw' : 'Take a Sip';
              const actionText = left === 1 ? `Finish ${def?.name ?? 'Treat'} (+3 🫘)` : `${verb} (${left} left)`;
              return (
                <>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#f5e8da] truncate">
                      {def?.isPastry ? '🥐' : def?.isIced ? '🧋' : '☕'} {def?.name ?? myServedOrder.drinkType}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((dot) => (
                        <span
                          key={dot}
                          className={`w-2 h-2 rounded-full ${
                            dot <= left ? 'bg-[#f2a65a]' : 'bg-[#3d241b] border border-[#6e4633]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onConsumeOrder(myServedOrder)}
                    className="w-full cafe-btn-primary rounded-lg py-1.5 text-[11px] font-pixel flex items-center justify-center gap-1.5"
                  >
                    <span>{actionText}</span>
                    <span className="opacity-75">(F)</span>
                  </button>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
