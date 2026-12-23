import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import chatHandler, {
  isInputPayloadTooLarge,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_LENGTH,
  MAX_RAW_BODY_BYTES,
  MAX_TOTAL_INPUT_CHARS,
  validateHistory,
} from '../api/chat.js';
import {
  buildRequestHistory,
  TUTOR_HISTORY_MESSAGE_CHARS,
  TUTOR_HISTORY_MESSAGES,
} from '../src/utils/tutorHistory.js';

const realFetch = globalThis.fetch;
const realKey = process.env.GEMINI_API_KEY;
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = realKey;
});

const longChat = (count, size) =>
  Array.from({ length: count }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    text: `${i} ${'x'.repeat(size)}`,
  }));

async function ask(body, ip) {
  const sent = [];
  process.env.GEMINI_API_KEY = 'chave-de-teste';
  globalThis.fetch = async (_url, options) => {
    sent.push(JSON.parse(options.body));
    return new Response('data: {"candidates":[{"content":{"parts":[{"text":"ok"}]}}]}\n\n');
  };
  const res = {
    statusCode: 200,
    output: '',
    setHeader() {},
    write(chunk) {
      this.output += chunk;
    },
    end() {
      this.writableEnded = true;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
    },
  };
  await chatHandler({ method: 'POST', headers: { 'x-forwarded-for': ip }, body }, res);
  return { res, sent };
}

test('cliente e servidor usam o mesmo recorte do histórico', () => {
  assert.equal(TUTOR_HISTORY_MESSAGES, MAX_HISTORY_MESSAGES);
  assert.equal(TUTOR_HISTORY_MESSAGE_CHARS, MAX_MESSAGE_LENGTH);
  const chat = longChat(20, 1500);
  assert.deepEqual(validateHistory(buildRequestHistory(chat)), validateHistory(chat));
});

test('buildRequestHistory ignora mensagens vazias e papéis inválidos', () => {
  assert.deepEqual(
    buildRequestHistory([
      { role: 'user', text: '  oi\n tudo ' },
      { role: 'assistant', text: '  ' },
      { role: 'system', text: 'x' },
      null,
    ]),
    [{ role: 'user', text: 'oi tudo' }],
  );
  assert.deepEqual(buildRequestHistory(undefined), []);
});

test('conversa de 20 mensagens longas continua, com e sem o recorte do cliente', async () => {
  const chat = longChat(20, 1400);
  for (const history of [buildRequestHistory(chat), chat]) {
    const { res, sent } = await ask({ message: 'E a drenagem linfática?', history }, '203.0.113.1');
    assert.equal(res.statusCode, 200);
    assert.match(res.output, /"delta":"ok"/);
    const { contents } = sent[0];
    assert.equal(contents.length, MAX_HISTORY_MESSAGES + 1);
    assert.ok(contents.every((c) => c.parts[0].text.length <= MAX_MESSAGE_LENGTH));
    assert.match(contents[0].parts[0].text, /^14 /);
  }
});

test('abuso de tamanho continua bloqueado antes de chegar ao modelo', async () => {
  const cases = {
    'mensagem gigante': { message: 'x'.repeat(MAX_TOTAL_INPUT_CHARS + 1) },
    'mensagem grande somada ao histórico usado': {
      message: 'x'.repeat(2000),
      history: longChat(6, 600),
    },
    'histórico acima do corpo bruto': { message: 'oi', history: longChat(200, 400) },
    'uma mensagem de histórico enorme': {
      message: 'oi',
      history: [{ role: 'user', text: 'x'.repeat(MAX_RAW_BODY_BYTES) }],
    },
    'contexto acima do corpo bruto': {
      message: 'oi',
      context: { summary: 'x'.repeat(MAX_RAW_BODY_BYTES) },
    },
  };
  for (const [name, body] of Object.entries(cases)) {
    const { res, sent } = await ask(body, '203.0.113.2');
    assert.equal(res.statusCode, 413, name);
    assert.equal(sent.length, 0, name);
  }
  assert.equal(isInputPayloadTooLarge({ message: 'oi', history: 'x'.repeat(100) }), false);
});
