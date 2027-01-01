import { useEffect, useRef } from 'react';
import type { Card } from '../api/types';
import { buzz, reducedMotion } from '../lib/env';
import { Blocks } from './Blocks';
import { Icon } from './icons';
import type { ChatActions } from './useChat';

interface Props { card: Card; mini: boolean; busy: string | null; error: string | null; desktop: boolean; sample?: boolean; accept?: string; actions: ChatActions }

export function Sheet({ card, mini, busy, error, desktop, sample, accept, actions }: Props) {
  const el = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const drag = useRef<{ y: number; dy: number; t: number; room: number } | null>(null);

  // a new step moves the focus into the sheet: first input in card mode, else the title
  useEffect(() => {
    const target = card.role === 'general' || card.role === 'who' ? title.current : el.current?.querySelector<HTMLElement>('input:not(:disabled)') ?? title.current;
    target?.focus({ preventScroll: true });
  }, [card]);

  const move = (v: string, transition = 'none') => { const s = el.current!.style; s.transition = transition; s.transform = v; };
  const setMini = (v: boolean) => actions.set({ cardMini: v });
  const handlers = desktop ? {} : {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      drag.current = { y: e.clientY, dy: 0, t: Date.now(), room: el.current!.offsetHeight - e.currentTarget.offsetHeight - 16 };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      d.dy = e.clientY - d.y;
      move(`translateY(${mini ? Math.max(-24, Math.min(0, d.dy * 0.3)) : d.dy < 0 ? d.dy * 0.18 : Math.min(d.dy, d.room)}px)`);
    },
    onPointerUp: () => end(),
    onPointerCancel: () => { drag.current = null; move('', ''); },
  };
  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (mini) { move('', ''); if (d.dy < 6) setMini(false); return; }
    const fast = d.dy / Math.max(1, Date.now() - d.t) > 0.5;
    if (d.dy > 70 || (fast && d.dy > 24)) {
      // becomes small; it never closes
      buzz(6); move(`translateY(${d.room}px)`, 'transform .28s cubic-bezier(.2,0,0,1)');
      setTimeout(() => { if (el.current) move('', ''); setMini(true); }, reducedMotion() ? 0 : 280);
    } else move('', d.dy ? 'transform .45s cubic-bezier(.34,1.36,.64,1)' : '');
  };

  return (
    <section ref={el} className={`sheet g2${mini ? ' mini' : ''}`} aria-label={card.title}>
      <div className="sh-top" {...handlers}>
        <div className="grab" />
        <div className="sh-h">
          <h3 ref={title} tabIndex={-1}>{card.title}</h3>
          {mini ? <button type="button" className="more" onClick={() => setMini(false)}>ادامه<Icon name="chev" size={14} /></button> : sample && <span className="sample">داده‌ی نمونه</span>}
        </div>
        {card.stages && <ol className="steps s4">{card.stages.labels.map((t, i) => <li key={t} className={`st${i <= card.stages!.current ? ' on' : ''}`} aria-current={i === card.stages!.current ? 'step' : undefined}>{t}</li>)}</ol>}
      </div>
      <div className="panel">
        {/* a new card object is a new server answer: the form starts again from its values */}
        <Blocks key={cardKey(card)} card={card} busy={busy} error={error} onSubmit={(a, v) => void actions.submit(a, v)} onUpload={() => file.current?.click()} />
      </div>
      <input ref={file} type="file" hidden accept={accept} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void actions.attach(f); }} />
    </section>
  );
}

const keys = new WeakMap<Card, number>();
let n = 0;
const cardKey = (c: Card) => { if (!keys.has(c)) keys.set(c, ++n); return keys.get(c)!; };
