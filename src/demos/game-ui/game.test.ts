import { describe, expect, it } from 'vitest'
import { INVENTORY_SIZE, countOf, gameReducer, initialGame, quests } from './game'

describe('game interface state', () => {
  it('buys items, stacks them and spends coins', () => {
    let state = initialGame()
    state = gameReducer(state, { type: 'buy', id: 'gem' })
    state = gameReducer(state, { type: 'buy', id: 'gem' })
    expect(countOf(state.inventory, 'gem')).toBe(3)
    expect(state.coins).toBe(70)
    expect(quests(state).find((quest) => quest.id === 'gems')!.progress).toBe(3)
  })

  it('refuses purchases without enough coins', () => {
    let state = { ...initialGame(), coins: 10 }
    state = gameReducer(state, { type: 'buy', id: 'lantern' })
    expect(state.message).toMatch(/Not enough coins/)
    expect(state.coins).toBe(10)
  })

  it('refuses purchases when the inventory is full', () => {
    const state = { ...initialGame(), coins: 10000, inventory: Array(INVENTORY_SIZE).fill({ id: 'key', qty: 1 }) }
    expect(gameReducer(state, { type: 'buy', id: 'lantern' }).message).toMatch(/full/)
  })

  it('halves damage with a shield and heals with potions', () => {
    let state = initialGame()
    state = gameReducer(state, { type: 'damage' })
    expect(state.health).toBe(76)
    state = gameReducer(state, { type: 'use', slot: 1 })
    expect(state.health).toBe(100)
    expect(countOf(state.inventory, 'potion')).toBe(1)
    expect(quests(state).find((quest) => quest.id === 'recover')!.progress).toBe(1)
    state = gameReducer(state, { type: 'buy', id: 'shield' })
    const shieldSlot = state.inventory.findIndex((slot) => slot?.id === 'shield')
    state = gameReducer(state, { type: 'equip', slot: shieldSlot })
    state = gameReducer(state, { type: 'damage' })
    expect(state.health).toBe(88)
  })

  it('drains stamina while sprinting and regenerates after', () => {
    let state = gameReducer(initialGame(), { type: 'sprint', on: true })
    state = gameReducer(state, { type: 'tick', dt: 1000 })
    expect(state.stamina).toBe(72)
    state = gameReducer(state, { type: 'sprint', on: false })
    state = gameReducer(state, { type: 'tick', dt: 1000 })
    expect(state.stamina).toBe(86)
  })
})
