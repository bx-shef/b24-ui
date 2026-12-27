import type { Scene, View } from './guestProgram'

// Serialized into the receiving frame, independent of the worker.
export function validScene(scene: Scene): boolean {
  if (!scene || !Array.isArray(scene.values) || !Array.isArray(scene.nodes) || scene.values.length > 400
    || JSON.stringify(scene).length > 96000 || !scene.values.every(value => ['boolean', 'string', 'number'].includes(typeof value))) return false
  let remaining = 400
  const index = (n: number) => Number.isInteger(n) && n >= 0 && n < scene.values.length
  function valid(nodes: View[], depth: number): boolean {
    return depth <= 32 && nodes.every((node) => {
      if (--remaining < 0 || !node || typeof node !== 'object' || Array.isArray(node)) return false
      const keys = Object.keys(node)
      if (node.index !== undefined) return keys.length === 1 && index(node.index)
      if (node.text !== undefined) return keys.length === 1 && typeof node.text === 'string'
      if (keys.some(key => !['tag', 'attrs', 'children', 'visible', 'action'].includes(key))) return false
      if (!node.tag || !['main', 'section', 'div', 'span', 'p', 'strong', 'h1', 'h2', 'h3', 'ul', 'li', 'B24Button', 'B24Badge'].includes(node.tag)) return false
      if (node.visible !== undefined && !index(node.visible)) return false
      if (!node.attrs || typeof node.attrs !== 'object' || Array.isArray(node.attrs)) return false
      for (const [key, value] of Object.entries(node.attrs)) {
        if (typeof value !== 'string') return false
        if (key === 'class' && /^[\w :-]+$/.test(value)) continue
        if (!node.tag.startsWith('B24') || !['label', 'size', 'color'].includes(key)) return false
      }
      const change = node.action
      if (change !== undefined) {
        if (node.tag !== 'B24Button' || !change || !index(change.index) || Object.keys(change).length !== 2) return false
        const value = scene.values[change.index]
        if ('set' in change ? typeof value !== typeof change.set : typeof value !== 'number' || ![1, -1].includes(change.delta)) return false
      }
      return Array.isArray(node.children) && valid(node.children, depth + 1)
    })
  }
  return valid(scene.nodes, 0)
}
