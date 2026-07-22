export function createGlowPulse(element: HTMLElement, color = '#00d4ff'): () => void {
  const start = () => {
    element.style.transition = 'box-shadow 1.5s ease-in-out';
    element.style.boxShadow = `0 0 15px ${color}40, 0 0 30px ${color}20`;
    setTimeout(() => {
      element.style.boxShadow = `0 0 5px ${color}20`;
    }, 750);
  };
  const interval = setInterval(start, 2000);
  start();
  return () => clearInterval(interval);
}

export function createXpFloat(
  container: HTMLElement,
  x: number,
  y: number,
  amount: number,
  color = '#00d4ff',
): void {
  const el = document.createElement('div');
  el.textContent = `+${amount} XP`;
  el.style.cssText = `
    position: fixed;
    left: ${x}px;
    top: ${y}px;
    color: ${color};
    font-family: 'Press Start 2P', monospace;
    font-size: 14px;
    pointer-events: none;
    z-index: 9999;
    text-shadow: 0 0 10px ${color}80;
    animation: xpFloat 1s ease-out forwards;
  `;
  container.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

export function createScreenShake(element: HTMLElement, intensity = 4, duration = 300): void {
  const start = performance.now();
  const originalTransform = element.style.transform;
  const tick = (now: number) => {
    const elapsed = now - start;
    if (elapsed >= duration) {
      element.style.transform = originalTransform;
      return;
    }
    const decay = 1 - elapsed / duration;
    const x = (Math.random() - 0.5) * intensity * decay;
    const y = (Math.random() - 0.5) * intensity * decay;
    element.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function createConfettiBurst(
  container: HTMLElement,
  x: number,
  y: number,
  count = 30,
): void {
  const colors = ['#00d4ff', '#7c3aed', '#ffd700', '#22ff66', '#ff3366', '#ffaa00'];
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    const color = colors[Math.floor(Math.random() * colors.length)];
    const size = 4 + Math.random() * 4;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const velocity = 80 + Math.random() * 120;
    const tx = Math.cos(angle) * velocity;
    const ty = Math.sin(angle) * velocity;
    particle.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      width: ${size}px;
      height: ${size * 1.5}px;
      background: ${color};
      border-radius: 2px;
      pointer-events: none;
      z-index: 9999;
      animation: confettiFall 2s ease-in forwards;
      --tx: ${tx}px;
      --ty: ${ty}px;
    `;
    particle.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${tx}px, ${ty + 300}px) rotate(${720 + Math.random() * 360}deg)`, opacity: 0 },
      ],
      { duration: 1500 + Math.random() * 1000, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'forwards' },
    );
    container.appendChild(particle);
    setTimeout(() => particle.remove(), 3000);
  }
}

export function createLevelUpFlash(element: HTMLElement): void {
  element.style.animation = 'levelUpFlash 0.8s ease-out';
  element.addEventListener('animationend', () => {
    element.style.animation = '';
  }, { once: true });
}
