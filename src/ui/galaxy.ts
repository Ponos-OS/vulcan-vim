export interface GalaxyBody {
  readonly number: number;
  readonly name: string;
  readonly open: boolean;
  readonly current: boolean;
}

export interface GalaxyHandlers {
  onWorld(world: number): void;
}

export interface Galaxy {
  readonly element: HTMLElement;
  update(bodies: readonly GalaxyBody[]): void;
}

interface BodyStyle {
  readonly name: string;
  readonly color: string;
  readonly radius: number;
  readonly periodSeconds: number;
}

const STYLES: readonly BodyStyle[] = [
  { name: 'Sun', color: '#ffd54a', radius: 0.13, periodSeconds: 0 },
  { name: 'Mercury', color: '#b0a99f', radius: 0.04, periodSeconds: 9 },
  { name: 'Venus', color: '#e8c07a', radius: 0.06, periodSeconds: 15 },
  { name: 'Earth', color: '#4a90d9', radius: 0.065, periodSeconds: 22 },
  { name: 'Mars', color: '#d1603d', radius: 0.05, periodSeconds: 32 },
  { name: 'Jupiter', color: '#d9a77a', radius: 0.1, periodSeconds: 50 },
  { name: 'Saturn', color: '#e3cf9a', radius: 0.085, periodSeconds: 70 },
  { name: 'Uranus', color: '#8fd9e0', radius: 0.07, periodSeconds: 95 },
  { name: 'Neptune', color: '#4d6fe0', radius: 0.07, periodSeconds: 120 },
];

export const BODY_NAMES: readonly string[] = STYLES.map((style) => style.name);

const FIRST_ORBIT = 0.24;
const ORBIT_STEP = 0.105;
const PHASE_STEP = 0.37;

function createBody(
  number: number,
  handlers: GalaxyHandlers,
): HTMLButtonElement {
  const style = STYLES[number - 1] as BodyStyle;
  const body = document.createElement('button');
  body.type = 'button';
  body.className = 'body';
  body.style.setProperty('--color', style.color);
  body.style.setProperty('--r', String(style.radius));
  body.dataset.body = style.name.toLowerCase();
  body.setAttribute('aria-label', style.name);
  const sphere = document.createElement('span');
  sphere.className = 'sphere';
  const label = document.createElement('span');
  label.className = 'name';
  label.textContent = style.name;
  body.append(sphere, label);
  body.addEventListener('click', () => {
    body.blur();
    handlers.onWorld(number);
  });
  return body;
}

export function createGalaxy(
  handlers: GalaxyHandlers,
  variant: 'full' | 'mini',
): Galaxy {
  const element = document.createElement('div');
  element.className = `galaxy ${variant}`;
  const plane = document.createElement('div');
  plane.className = 'plane';
  element.append(plane);

  const buttons = new Map<number, HTMLButtonElement>();
  const sun = createBody(1, handlers);
  sun.classList.add('sun');
  buttons.set(1, sun);
  plane.append(sun);

  for (let number = 2; number <= STYLES.length; number++) {
    const style = STYLES[number - 1] as BodyStyle;
    const orbit = document.createElement('div');
    orbit.className = 'orbit';
    orbit.style.setProperty(
      '--d',
      String(FIRST_ORBIT + (number - 2) * ORBIT_STEP),
    );
    orbit.style.setProperty('--period', `${style.periodSeconds}s`);
    orbit.style.setProperty('--phase', String((number * PHASE_STEP) % 1));
    const body = createBody(number, handlers);
    buttons.set(number, body);
    orbit.append(body);
    plane.append(orbit);
  }

  return {
    element,
    update(bodies) {
      for (const { number, name, open, current } of bodies) {
        const button = buttons.get(number);
        if (!button) {
          continue;
        }
        button.disabled = !open;
        button.title = open ? name : `${name} (locked)`;
        button.classList.toggle('current', current);
      }
    },
  };
}
