const live = process.env.MOTIF_LIVE_AI === '1';
const gatewayUrl = process.env.MOTIF_AI_GATEWAY_URL;
const model = process.env.MOTIF_AI_MODEL || 'gateway-default';

if (!live || !gatewayUrl) {
  console.log('Skipping live AI gateway smoke. Set MOTIF_LIVE_AI=1 and MOTIF_AI_GATEWAY_URL to run it.');
  process.exit(0);
}

const currentScene = {
  name: 'Live smoke current scene',
  width: 640,
  height: 360,
  duration: 3,
  fps: 60,
  background: '#101014',
  palette: ['#101014', '#D97757', '#F2F2F2'],
  entities: [
    {
      id: 'headline',
      name: 'Headline',
      type: 'text',
      x: 320,
      y: 180,
      text: 'Live smoke before',
      font: 'sans',
      fontSize: 48,
      weight: 700,
      fill: '#F2F2F2',
    },
  ],
};

const baseContext = {
  workspace: {
    width: currentScene.width,
    height: currentScene.height,
    fps: currentScene.fps,
    duration: currentScene.duration,
    aspect: '16:9',
  },
  sceneDefaults: {
    palette: currentScene.palette,
    defaultEase: 'quintOut',
    audio: { theme: 'thock' },
  },
};

function extractJson(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) return text.slice(start, end + 1);
  throw new Error('No JSON object found in gateway text response.');
}

function sceneFromPayload(payload, label) {
  const rawScene = payload.scene ?? (typeof payload.text === 'string' ? JSON.parse(extractJson(payload.text)) : null);
  if (!rawScene || typeof rawScene !== 'object') {
    throw new Error(`${label} response did not include a scene or JSON scene text.`);
  }
  if (typeof rawScene.name !== 'string' || !rawScene.name.trim()) {
    throw new Error(`${label} scene is missing a name.`);
  }
  if (!Number.isFinite(rawScene.width) || !Number.isFinite(rawScene.height)) {
    throw new Error(`${label} scene is missing finite width/height.`);
  }
  if (!Array.isArray(rawScene.entities) || rawScene.entities.length === 0) {
    throw new Error(`${label} scene must include at least one entity.`);
  }
  return rawScene;
}

function proofFromPayload(payload, label) {
  if (typeof payload.provider !== 'string' || !payload.provider.trim()) {
    throw new Error(`${label} response is missing provider proof.`);
  }
  if (typeof payload.requestId !== 'string' || !payload.requestId.trim()) {
    throw new Error(`${label} response is missing requestId proof.`);
  }
  return `${payload.provider.trim()} / ${payload.requestId.trim()}`;
}

async function postGateway(label, request) {
  const response = await fetch(gatewayUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail = payload?.error?.message ?? payload?.error ?? response.status;
    throw new Error(`${label} failed: ${detail}`);
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error(`${label} response was not JSON.`);
  }

  return {
    payload,
    proof: proofFromPayload(payload, label),
    scene: sceneFromPayload(payload, label),
  };
}

function requestBody(mode, message, context) {
  return {
    schema: 'motif.ai.scene.v1',
    mode,
    model,
    system: 'Return only a Motif scene JSON object.',
    message,
    metadata: { source: 'motif-live-smoke', context },
  };
}

const check = await postGateway(
  'gateway check',
  requestBody('new', 'Connection test: return a tiny Motif scene with one text layer that says Gateway verified.', baseContext)
);

const generated = await postGateway(
  'new-scene generation',
  requestBody('new', 'Create a tiny 640x360 Motif scene with one text layer that says Live smoke generated.', baseContext)
);

const edited = await postGateway(
  'selected-object edit',
  requestBody(
    'edit',
    [
      'CURRENT SCENE',
      JSON.stringify(currentScene),
      'EDITOR CONTEXT',
      JSON.stringify({ ...baseContext, selectedIds: ['headline'], primarySelection: 'headline', playhead: 0 }),
      'Change the selected text layer to say Live smoke edited.',
    ].join('\n'),
    { ...baseContext, selectedIds: ['headline'], primarySelection: 'headline', playhead: 0 }
  )
);

console.log(
  [
    'AI gateway live smoke passed.',
    `check=${check.proof}`,
    `new=${generated.proof}`,
    `edit=${edited.proof}`,
    `generatedScene="${generated.scene.name}"`,
    `editedScene="${edited.scene.name}"`,
  ].join(' ')
);
