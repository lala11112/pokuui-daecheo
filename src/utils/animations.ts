import Phaser from 'phaser';

export function breathe(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, scaleAmount = 1.02, duration = 2200): Phaser.Tweens.Tween {
  // Multiply against the target's *current* scale so callers that resized the
  // GameObject via setDisplaySize / setScale don't get clobbered back to 1.0.
  const t = target as unknown as { scaleX?: number; scaleY?: number };
  const baseX = t.scaleX ?? 1;
  const baseY = t.scaleY ?? 1;
  return scene.tweens.add({
    targets: target,
    scaleX: { from: baseX, to: baseX * scaleAmount },
    scaleY: { from: baseY, to: baseY * scaleAmount },
    duration,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  });
}

export function bobY(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, dy = 6, duration = 1800): Phaser.Tweens.Tween {
  return scene.tweens.add({
    targets: target,
    y: `+=${dy}`,
    duration,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  });
}

export function fadeIn(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, duration = 400): Phaser.Tweens.Tween {
  (target as any).alpha = 0;
  return scene.tweens.add({
    targets: target,
    alpha: 1,
    duration,
    ease: 'Quad.easeOut',
  });
}

export function fadeOut(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, duration = 300): Phaser.Tweens.Tween {
  return scene.tweens.add({
    targets: target,
    alpha: 0,
    duration,
    ease: 'Quad.easeIn',
  });
}

/**
 * Lightweight rain particle field. Returns a destroyer fn.
 */
export function makeRain(
  scene: Phaser.Scene,
  intensity: 'light' | 'heavy' = 'light',
): () => void {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const drops: Phaser.GameObjects.Rectangle[] = [];
  const count = intensity === 'heavy' ? 220 : 90;
  const speed = intensity === 'heavy' ? 1100 : 700;
  const length = intensity === 'heavy' ? 22 : 14;
  const color = 0xa6c8ff;
  const alpha = intensity === 'heavy' ? 0.55 : 0.35;

  for (let i = 0; i < count; i++) {
    const x = Phaser.Math.Between(-50, w + 50);
    const y = Phaser.Math.Between(-h, h);
    const drop = scene.add.rectangle(x, y, 2, length, color, alpha).setDepth(900);
    drop.setOrigin(0.5, 0);
    drops.push(drop);
  }

  const event = scene.time.addEvent({
    delay: 16,
    loop: true,
    callback: () => {
      const dt = 16 / 1000;
      for (const d of drops) {
        d.y += speed * dt;
        d.x -= 80 * dt;
        if (d.y > h + 20) {
          d.y = -20;
          d.x = Phaser.Math.Between(-50, w + 50);
        }
      }
    },
  });

  return () => {
    event.remove(false);
    for (const d of drops) d.destroy();
  };
}
