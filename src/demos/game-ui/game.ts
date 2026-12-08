export type ItemKind = 'weapon' | 'shield' | 'potion' | 'tonic' | 'gem' | 'key' | 'lantern' | 'map'
export type Rarity = 'common' | 'rare' | 'epic'

export type ItemDef = { id: string; name: string; kind: ItemKind; rarity: Rarity; description: string; stack: number; price?: number }

export const items: Record<string, ItemDef> = {
  sword: { id: 'sword', name: 'Iron Sword', kind: 'weapon', rarity: 'common', description: 'Reliable and well balanced.', stack: 1 },
  shield: { id: 'shield', name: 'Oak Shield', kind: 'shield', rarity: 'common', description: 'Blocks part of incoming damage when equipped.', stack: 1, price: 80 },
  potion: { id: 'potion', name: 'Health Potion', kind: 'potion', rarity: 'common', description: 'Restores 35 health.', stack: 10, price: 25 },
  tonic: { id: 'tonic', name: 'Stamina Tonic', kind: 'tonic', rarity: 'rare', description: 'Refills stamina instantly.', stack: 10, price: 20 },
  gem: { id: 'gem', name: 'Blue Gem', kind: 'gem', rarity: 'rare', description: 'A collectible. Quests ask for these.', stack: 20, price: 40 },
  key: { id: 'key', name: 'Vault Key', kind: 'key', rarity: 'epic', description: 'Opens something, somewhere.', stack: 1 },
  lantern: { id: 'lantern', name: 'Lantern', kind: 'lantern', rarity: 'rare', description: 'Lights up dark caves.', stack: 1, price: 60 },
  map: { id: 'map', name: 'Island Map', kind: 'map', rarity: 'common', description: 'Shows the nearby islands.', stack: 1 },
}

export const shopStock = ['potion', 'tonic', 'gem', 'lantern', 'shield']

export type Slot = { id: string; qty: number } | null

export type GameState = {
  coins: number
  health: number
  maxHealth: number
  stamina: number
  sprinting: boolean
  inventory: Slot[]
  equipped: { weapon: string | null; shield: string | null }
  purchases: number
  tookDamage: boolean
  message: string
}

export const INVENTORY_SIZE = 16

export const initialGame = (): GameState => {
  const inventory: Slot[] = Array(INVENTORY_SIZE).fill(null)
  inventory[0] = { id: 'sword', qty: 1 }
  inventory[1] = { id: 'potion', qty: 2 }
  inventory[2] = { id: 'gem', qty: 1 }
  inventory[3] = { id: 'map', qty: 1 }
  inventory[5] = { id: 'key', qty: 1 }
  return { coins: 150, health: 100, maxHealth: 100, stamina: 100, sprinting: false, inventory, equipped: { weapon: null, shield: null }, purchases: 0, tookDamage: false, message: '' }
}

export type GameAction =
  | { type: 'buy'; id: string }
  | { type: 'use'; slot: number }
  | { type: 'equip'; slot: number }
  | { type: 'drop'; slot: number }
  | { type: 'damage' }
  | { type: 'sprint'; on: boolean }
  | { type: 'tick'; dt: number }
  | { type: 'reset' }

export function addItem(inventory: Slot[], id: string): Slot[] | null {
  const def = items[id]
  const next = [...inventory]
  const stackIndex = next.findIndex((slot) => slot?.id === id && slot.qty < def.stack)
  if (stackIndex >= 0) {
    next[stackIndex] = { id, qty: next[stackIndex]!.qty + 1 }
    return next
  }
  const empty = next.findIndex((slot) => slot === null)
  if (empty < 0) return null
  next[empty] = { id, qty: 1 }
  return next
}

const removeOne = (inventory: Slot[], index: number): Slot[] => {
  const next = [...inventory]
  const slot = next[index]
  if (!slot) return next
  next[index] = slot.qty > 1 ? { id: slot.id, qty: slot.qty - 1 } : null
  return next
}

export const countOf = (inventory: Slot[], id: string) => inventory.reduce((sum, slot) => sum + (slot?.id === id ? slot.qty : 0), 0)

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'buy': {
      const def = items[action.id]
      if (!def?.price) return state
      if (state.coins < def.price) return { ...state, message: `Not enough coins for ${def.name}.` }
      const inventory = addItem(state.inventory, action.id)
      if (!inventory) return { ...state, message: 'Your inventory is full.' }
      return { ...state, inventory, coins: state.coins - def.price, purchases: state.purchases + 1, message: `Bought ${def.name}.` }
    }
    case 'use': {
      const slot = state.inventory[action.slot]
      if (!slot) return state
      const def = items[slot.id]
      if (def.kind === 'potion') {
        if (state.health >= state.maxHealth) return { ...state, message: 'Health is already full.' }
        return { ...state, health: Math.min(state.maxHealth, state.health + 35), inventory: removeOne(state.inventory, action.slot), message: 'Health restored.' }
      }
      if (def.kind === 'tonic') {
        if (state.stamina >= 100) return { ...state, message: 'Stamina is already full.' }
        return { ...state, stamina: 100, inventory: removeOne(state.inventory, action.slot), message: 'Stamina refilled.' }
      }
      return { ...state, message: `${def.name} can’t be used here.` }
    }
    case 'equip': {
      const slot = state.inventory[action.slot]
      if (!slot) return state
      const def = items[slot.id]
      if (def.kind !== 'weapon' && def.kind !== 'shield') return state
      const key = def.kind
      const isEquipped = state.equipped[key] === slot.id
      return { ...state, equipped: { ...state.equipped, [key]: isEquipped ? null : slot.id }, message: isEquipped ? `${def.name} unequipped.` : `${def.name} equipped.` }
    }
    case 'drop': {
      const slot = state.inventory[action.slot]
      if (!slot) return state
      const def = items[slot.id]
      const inventory = [...state.inventory]
      inventory[action.slot] = null
      const stillHas = countOf(inventory, slot.id) > 0
      const equipped = { ...state.equipped }
      if (!stillHas && equipped.weapon === slot.id) equipped.weapon = null
      if (!stillHas && equipped.shield === slot.id) equipped.shield = null
      return { ...state, inventory, equipped, message: `Dropped ${def.name}.` }
    }
    case 'damage': {
      if (state.health <= 0) return state
      const amount = state.equipped.shield ? 12 : 24
      const health = Math.max(0, state.health - amount)
      return { ...state, health, tookDamage: true, message: health === 0 ? 'Knocked out. Use Reset to respawn.' : `Took ${amount} damage${state.equipped.shield ? ' (shield blocked half)' : ''}.` }
    }
    case 'sprint':
      if (action.on && state.stamina <= 0) return { ...state, message: 'Too tired to sprint.' }
      return { ...state, sprinting: action.on }
    case 'tick': {
      const seconds = action.dt / 1000
      if (state.sprinting) {
        const stamina = Math.max(0, state.stamina - 28 * seconds)
        return { ...state, stamina, sprinting: stamina > 0, message: stamina === 0 ? 'Out of stamina.' : state.message }
      }
      if (state.stamina >= 100) return state
      return { ...state, stamina: Math.min(100, state.stamina + 14 * seconds) }
    }
    case 'reset':
      return initialGame()
  }
}

export function quests(state: GameState) {
  const gems = countOf(state.inventory, 'gem')
  return [
    { id: 'gems', name: 'Collect three Blue Gems', progress: Math.min(gems, 3), goal: 3 },
    { id: 'shop', name: 'Buy something from the shop', progress: Math.min(state.purchases, 1), goal: 1 },
    { id: 'equip', name: 'Equip a weapon', progress: state.equipped.weapon ? 1 : 0, goal: 1 },
    { id: 'recover', name: 'Recover to full health after taking damage', progress: state.tookDamage && state.health === state.maxHealth ? 1 : 0, goal: 1 },
  ]
}
