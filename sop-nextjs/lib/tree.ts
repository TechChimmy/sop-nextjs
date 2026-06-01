import type { Entity, Accelerator } from '@/types';

export function buildEntityTree(entities: Entity[], accelerators: Accelerator[] = []): Entity[] {
  const entityMap: Record<string, Entity> = {};
  const roots: Entity[] = [];

  entities.forEach((entity) => {
    entityMap[entity.id] = { ...entity, accelerators: [], children: [] };
  });

  accelerators.forEach((acc) => {
    if (entityMap[acc.entity_id]) {
      entityMap[acc.entity_id].accelerators!.push(acc);
    }
  });

  entities.forEach((entity) => {
    const mapped = entityMap[entity.id];
    if (entity.parent_id && entityMap[entity.parent_id]) {
      entityMap[entity.parent_id].children!.push(mapped);
    } else {
      roots.push(mapped);
    }
  });

  const sortTree = (node: Entity) => {
    if (node.children && node.children.length > 0) {
      node.children.sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
      node.children.forEach(sortTree);
    }
  };

  roots.sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
  roots.forEach(sortTree);

  return roots;
}

export function computeTreeLevels(nodes: Entity[], depth = 1): Entity[] {
  return nodes.map((node) => ({
    ...node,
    calculatedLevel: node.entity_type === 'task' ? 'Task' : `L${depth}`,
    children: node.children ? computeTreeLevels(node.children, depth + 1) : [],
  }));
}

export function getEntityDepth(nodes: Entity[], id: string, depth = 1): number {
  for (const node of nodes) {
    if (node.id === id) return depth;
    if (node.children && node.children.length > 0) {
      const found = getEntityDepth(node.children, id, depth + 1);
      if (found) return found;
    }
  }
  return 1;
}

export function findNodeInTree(nodes: Entity[], id: string): Entity | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children && node.children.length > 0) {
      const found = findNodeInTree(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function detectAcceleratorType(filenameOrUrl: string): string {
  const ext = filenameOrUrl.split('.').pop()?.toLowerCase() || '';
  if (['pdf', 'docx', 'doc', 'txt', 'pptx', 'ppt'].includes(ext)) return 'document';
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'template';
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp'].includes(ext)) return 'image';
  if (['mp4', 'mov', 'webm', 'avi', 'mkv', 'wmv'].includes(ext)) return 'video';
  return 'link';
}

export function isValidUUID(uuid: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid);
}
