import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { INVENTORY_SIZE, gameReducer, initialGame, items, quests, shopStock, type ItemKind } from './game'
import styles from './GameUi.module.css'

function ItemIcon({ kind }: { kind: ItemKind }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (kind) {
    case 'weapon':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M24 5 L27 5 L27 8 L13 22 L10 19 Z" />
          <path {...common} d="M8 17 L15 24 M7 25 L11 21" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M16 4 L26 8 C26 17 22 24 16 28 C10 24 6 17 6 8 Z" />
          <path {...common} d="M16 9 V23" />
        </svg>
      )
    case 'potion':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M13 4 H19 M14 4 V11 L8 22 C6.5 25 8.5 28 12 28 H20 C23.5 28 25.5 25 24 22 L18 11 V4" />
          <path d="M10 21 H22 L23.4 23.6 C24 25.4 22.8 26.5 21 26.5 H11 C9.2 26.5 8 25.4 8.6 23.6 Z" fill="currentColor" opacity="0.55" />
        </svg>
      )
    case 'tonic':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <rect {...common} x="10" y="9" width="12" height="19" rx="3" />
          <path {...common} d="M13 4 H19 V9 H13 Z" />
          <path {...common} d="M17 13 L14 19 H18 L15 25" />
        </svg>
      )
    case 'gem':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M9 6 H23 L28 13 L16 28 L4 13 Z" />
          <path {...common} d="M4 13 H28 M12 6 L16 13 L20 6 M16 13 V28" />
        </svg>
      )
    case 'key':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <circle {...common} cx="10" cy="16" r="5" />
          <path {...common} d="M15 16 H28 M24 16 V21 M28 16 V20" />
        </svg>
      )
    case 'lantern':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M12 6 H20 M16 3 V6 M10 9 H22 L21 24 H11 Z M9 27 H23" />
          <path d="M16 13 C18 15.5 18.5 18 16 20.5 C13.5 18 14 15.5 16 13 Z" fill="currentColor" />
        </svg>
      )
    case 'map':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path {...common} d="M5 8 L12 5 L20 8 L27 5 V24 L20 27 L12 24 L5 27 Z M12 5 V24 M20 8 V27" />
        </svg>
      )
  }
}

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: 'health' | 'stamina' }) {
  const ratio = Math.max(0, Math.min(1, value / max))
  return (
    <div className={styles.barRow}>
      <span className={styles.barLabel}>{label}</span>
      <span className={styles.bar} data-tone={tone} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)}>
        <span className={styles.barGhost} style={{ transform: `scaleX(${ratio})` }} />
        <span className={styles.barFill} style={{ transform: `scaleX(${ratio})` }} />
      </span>
      <span className={styles.barValue}>
        {Math.round(value)}/{max}
      </span>
    </div>
  )
}

const LUAU = `local Inventory = {}
Inventory.__index = Inventory

function Inventory.new(size: number)
  return setmetatable({ slots = table.create(size, false) }, Inventory)
end

function Inventory:add(itemId: string, maxStack: number): boolean
  for _, slot in self.slots do
    if slot and slot.id == itemId and slot.qty < maxStack then
      slot.qty += 1
      return true
    end
  end
  local empty = table.find(self.slots, false)
  if not empty then return false end
  self.slots[empty] = { id = itemId, qty = 1 }
  return true
end

return Inventory`

export default function GameUi() {
  const [state, dispatch] = useReducer(gameReducer, undefined, initialGame)
  const [selected, setSelected] = useState(0)
  const gridRef = useRef<HTMLDivElement>(null)
  const regenerating = state.sprinting || state.stamina < 100

  useEffect(() => {
    if (!regenerating) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      dispatch({ type: 'tick', dt: Math.min(500, now - last) })
      last = now
    }, 100)
    return () => window.clearInterval(id)
  }, [regenerating])

  const slot = state.inventory[selected]
  const def = slot ? items[slot.id] : null
  const equippable = def && (def.kind === 'weapon' || def.kind === 'shield')
  const usable = def && (def.kind === 'potion' || def.kind === 'tonic')
  const isEquipped = def ? state.equipped.weapon === def.id || state.equipped.shield === def.id : false

  const onGridKey = (event: KeyboardEvent) => {
    const columns = 4
    const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = Math.max(0, Math.min(INVENTORY_SIZE - 1, selected + moves[event.key]))
    setSelected(next)
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-slot="${next}"]`)?.focus()
  }

  return (
    <div className={styles.app}>
      <header className={styles.hud}>
        <div className={styles.bars}>
          <Bar label="Health" value={state.health} max={state.maxHealth} tone="health" />
          <Bar label="Stamina" value={state.stamina} max={100} tone="stamina" />
        </div>
        <div className={styles.hudActions}>
          <button type="button" onClick={() => dispatch({ type: 'damage' })} disabled={state.health <= 0}>
            Take a hit
          </button>
          <button
            type="button"
            aria-pressed={state.sprinting}
            onClick={() => dispatch({ type: 'sprint', on: !state.sprinting })}
            disabled={state.health <= 0}
          >
            {state.sprinting ? 'Stop sprinting' : 'Sprint'}
          </button>
          <button type="button" onClick={() => dispatch({ type: 'reset' })}>
            Reset
          </button>
        </div>
        <p className={styles.coins} aria-label={`${state.coins} coins`}>
          <span className={styles.coin} aria-hidden="true" />
          {state.coins}
        </p>
      </header>

      <p className={styles.toast} role="status" key={state.message + state.coins + state.health}>
        {state.message}
      </p>

      <section className={styles.panel} aria-labelledby="game-inv">
        <h3 id="game-inv" className={styles.panelTitle}>
          Inventory
        </h3>
        <div ref={gridRef} className={styles.grid} role="group" aria-label="Inventory slots. Use arrow keys to move." onKeyDown={onGridKey}>
          {state.inventory.map((item, index) => {
            const itemDef = item ? items[item.id] : null
            const equipped = itemDef && (state.equipped.weapon === itemDef.id || state.equipped.shield === itemDef.id)
            return (
              <button
                key={index}
                type="button"
                data-slot={index}
                className={styles.slot}
                data-rarity={itemDef?.rarity}
                aria-pressed={selected === index}
                tabIndex={selected === index ? 0 : -1}
                onClick={() => setSelected(index)}
                aria-label={itemDef ? `${itemDef.name}${item!.qty > 1 ? `, ${item!.qty}` : ''}${equipped ? ', equipped' : ''}` : `Empty slot ${index + 1}`}
              >
                {itemDef && <ItemIcon kind={itemDef.kind} />}
                {item && item.qty > 1 && <span className={styles.qty}>{item.qty}</span>}
                {equipped && <span className={styles.equippedMark} aria-hidden="true">E</span>}
              </button>
            )
          })}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="game-detail">
        <h3 id="game-detail" className={styles.panelTitle}>
          {def ? def.name : 'Empty slot'}
        </h3>
        {def ? (
          <div className={styles.detail}>
            <p className={styles.rarity} data-rarity={def.rarity}>
              {def.rarity}
            </p>
            <p>{def.description}</p>
            <div className={styles.detailActions}>
              {usable && (
                <button type="button" className={styles.primary} onClick={() => dispatch({ type: 'use', slot: selected })}>
                  Use
                </button>
              )}
              {equippable && (
                <button type="button" className={styles.primary} onClick={() => dispatch({ type: 'equip', slot: selected })}>
                  {isEquipped ? 'Unequip' : 'Equip'}
                </button>
              )}
              <button type="button" onClick={() => dispatch({ type: 'drop', slot: selected })}>
                Drop
              </button>
            </div>
          </div>
        ) : (
          <p className={styles.muted}>Select an item to see what it does. Buy more in the shop.</p>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="game-shop">
        <h3 id="game-shop" className={styles.panelTitle}>
          Shop
        </h3>
        <ul role="list" className={styles.shop}>
          {shopStock.map((id) => {
            const item = items[id]
            const affordable = state.coins >= (item.price ?? 0)
            return (
              <li key={id} data-rarity={item.rarity}>
                <span className={styles.shopIcon}>
                  <ItemIcon kind={item.kind} />
                </span>
                <span className={styles.shopName}>{item.name}</span>
                <button type="button" className={styles.buy} onClick={() => dispatch({ type: 'buy', id })} aria-disabled={!affordable} aria-label={`Buy ${item.name} for ${item.price} coins`}>
                  <span className={styles.coin} aria-hidden="true" />
                  {item.price}
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className={styles.panel} aria-labelledby="game-quests">
        <h3 id="game-quests" className={styles.panelTitle}>
          Quests
        </h3>
        <ul role="list" className={styles.quests}>
          {quests(state).map((quest) => {
            const done = quest.progress >= quest.goal
            return (
              <li key={quest.id} data-done={done || undefined}>
                <span className={styles.questCheck} aria-hidden="true" />
                <span className={styles.questName}>
                  {quest.name}
                  <span className="visually-hidden">{done ? ', complete' : `, ${quest.progress} of ${quest.goal}`}</span>
                </span>
                <span className={styles.questProgress} aria-hidden="true">
                  {quest.progress}/{quest.goal}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <details className={styles.luau}>
        <summary>How the inventory logic maps to Luau</summary>
        <p>The same stacking rule, written as a Roblox ModuleScript. Shown for illustration; it does not run on this page.</p>
        <pre tabIndex={0}>{LUAU}</pre>
      </details>
    </div>
  )
}
