export type Command =
  | { intent: 'create_patient'; name: string }
  | { intent: 'find_patient'; name: string }
  | { intent: 'create_record'; patientName: string }
  | { intent: 'send_record'; patientName: string }
  | { intent: 'help' }
  | { intent: 'unknown'; raw: string };

const patterns: Array<{ regex: RegExp; build: (m: RegExpMatchArray) => Command }> = [
  {
    regex: /^criar\s+paciente\s+(.+)$/i,
    build: (m) => ({ intent: 'create_patient', name: m[1]!.trim() }),
  },
  {
    regex: /^buscar\s+paciente\s+(.+)$/i,
    build: (m) => ({ intent: 'find_patient', name: m[1]!.trim() }),
  },
  {
    regex: /^(?:nova|criar)\s+ficha(?:\s+anest[ée]sica)?\s+(?:para|do|da)\s+(.+)$/i,
    build: (m) => ({ intent: 'create_record', patientName: m[1]!.trim() }),
  },
  {
    regex: /^enviar\s+ficha\s+(?:do|da|de)\s+(.+)$/i,
    build: (m) => ({ intent: 'send_record', patientName: m[1]!.trim() }),
  },
  {
    regex: /^(ajuda|help|menu)$/i,
    build: () => ({ intent: 'help' }),
  },
];

export function parseCommand(text: string): Command {
  const clean = text.trim();
  for (const { regex, build } of patterns) {
    const match = clean.match(regex);
    if (match) return build(match);
  }
  return { intent: 'unknown', raw: clean };
}
