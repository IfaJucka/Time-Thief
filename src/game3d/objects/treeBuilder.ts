export type VoxelTreeForm = 'oak' | 'pine' | 'bush';

export interface TreeCube {
  position: readonly [number, number, number];
  scale: readonly [number, number, number];
  variation: number;
}

export interface VoxelTreeShape {
  wood: readonly TreeCube[];
  leaves: readonly TreeCube[];
  fruit: readonly TreeCube[];
}

function hashSeed(seed: string): number {
  let value = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    value = Math.imul(value ^ seed.charCodeAt(index), 16777619);
  }
  return value >>> 0;
}

function sample(seed: number, index: number): number {
  let value = Math.imul(seed ^ index, 2246822519);
  value = Math.imul(value ^ (value >>> 13), 3266489917);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

export function buildVoxelTree(seedText: string, form: VoxelTreeForm = 'oak'): VoxelTreeShape {
  const seed = hashSeed(seedText);
  const wood: TreeCube[] = [];
  const leaves: TreeCube[] = [];
  const fruit: TreeCube[] = [];
  let variation = 0;
  const add = (
    target: TreeCube[],
    x: number,
    y: number,
    z: number,
    scale: readonly [number, number, number],
  ) => {
    target.push({
      position: [
        x + (sample(seed, variation + 1) - 0.5) * 0.12,
        y,
        z + (sample(seed, variation + 2) - 0.5) * 0.12,
      ],
      scale,
      variation: variation % 3,
    });
    variation += 3;
  };

  const trunkHeight = form === 'pine' ? 5 : form === 'bush' ? 1 : 4;
  for (let layer = 0; layer < trunkHeight; layer += 1) {
    add(wood, 0, layer + 0.5, 0, [0.72, 0.9, 0.72]);
  }

  if (form !== 'bush') {
    const branchCount = form === 'pine' ? 2 : 3;
    for (let branch = 0; branch < branchCount; branch += 1) {
      const direction = branch / branchCount * Math.PI * 2 + sample(seed, branch + 11) * 0.45;
      const y = 1.7 + branch * 0.48;
      for (let segment = 1; segment <= 2; segment += 1) {
        const distance = segment * 0.65;
        add(
          wood,
          Math.cos(direction) * distance,
          y + segment * 0.22,
          Math.sin(direction) * distance,
          [0.5, 0.52, 0.5],
        );
      }
    }
    for (let root = 0; root < 4; root += 1) {
      const direction = root * Math.PI / 2 + sample(seed, root + 31) * 0.18;
      add(
        wood,
        Math.cos(direction) * 0.75,
        0.14,
        Math.sin(direction) * 0.75,
        [0.9, 0.28, 0.64],
      );
    }
  }

  if (form === 'oak') {
    let leafIndex = 0;
    for (let layer = 0; layer < 3; layer += 1) {
      for (let x = -2; x <= 2; x += 1) {
        for (let z = -2; z <= 2; z += 1) {
          if (Math.abs(x) + Math.abs(z) > 3 || sample(seed, leafIndex + 101) < 0.13) {
            leafIndex += 1;
            continue;
          }
          add(
            leaves,
            x * 0.78,
            3.25 + layer * 0.78 + (sample(seed, leafIndex + 151) - 0.5) * 0.22,
            z * 0.78,
            [0.78 + sample(seed, leafIndex + 201) * 0.18, 0.72, 0.78],
          );
          if (sample(seed, leafIndex + 251) > 0.87) {
            add(fruit, x * 0.78, 3.05 + layer * 0.78, z * 0.78, [0.22, 0.22, 0.22]);
          }
          leafIndex += 1;
        }
      }
    }
  } else if (form === 'pine') {
    for (let layer = 0; layer < 5; layer += 1) {
      const radius = 2 - layer * 0.28;
      const y = 1.7 + layer * 0.82;
      for (let side = 0; side < 8; side += 1) {
        if (sample(seed, layer * 11 + side + 401) < 0.12) continue;
        const angle = side * Math.PI / 4;
        add(
          leaves,
          Math.cos(angle) * radius,
          y,
          Math.sin(angle) * radius,
          [0.72, 0.66 + sample(seed, side + 501) * 0.16, 0.72],
        );
      }
    }
  } else {
    for (let index = 0; index < 12; index += 1) {
      const angle = index * Math.PI / 6;
      const radius = 0.62 + sample(seed, index + 601) * 0.48;
      add(
        leaves,
        Math.cos(angle) * radius,
        0.95 + sample(seed, index + 701) * 0.85,
        Math.sin(angle) * radius,
        [0.72, 0.68, 0.72],
      );
    }
  }

  return { wood, leaves, fruit };
}

export function buildRootBridge(seedText: string): readonly TreeCube[] {
  const seed = hashSeed(seedText);
  return Array.from({ length: 5 }, (_, index) => {
    const x = 2.2 + index * 0.75;
    const arch = Math.sin((index / 4) * Math.PI);
    return {
      position: [x, 0.35 + arch * 0.65, 1.48] as const,
      scale: [1.1, 0.5 + arch * 0.25, 1.1] as const,
      variation: (seed + index) % 3,
    };
  });
}
