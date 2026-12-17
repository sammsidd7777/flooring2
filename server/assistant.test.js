import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { createAssistantServer } from './index.js';

const scenarios = [
  ['greeting', [{ role: 'user', content: 'Hi' }]],
  ['English welcome', [{ role: 'user', content: 'Good morning, can you help me choose a carpet?' }]],
  ['living room recommendation', [{ role: 'user', content: 'I need a carpet for my living room.' }]],
  ['Hinglish room request', [{ role: 'user', content: 'Living room ke liye carpet chahiye.' }]],
  ['colour and style', [{ role: 'user', content: 'My room is modern with beige walls. What colours could work?' }]],
  ['room measurement in feet', [{ role: 'user', content: 'My room is 12 x 15 feet.' }]],
  ['room measurement in metres', [{ role: 'user', content: 'Room 3.6 by 4.5 meters ka hai.' }]],
  ['listed product price', [{ role: 'user', content: 'What is the listed price for Axminster Carpet?' }]],
  ['commercial product', [{ role: 'user', content: 'Which carpet types are listed for an office?' }]],
  ['material question', [{ role: 'user', content: 'What material is the nylon printed carpet?' }]],
  ['product specification', [{ role: 'user', content: 'What thickness is listed for hand tufted carpet?' }]],
  ['unlisted product detail', [{ role: 'user', content: 'Do you have wool carpet in stock?' }]],
  ['hospitality use', [{ role: 'user', content: 'Need something for a hotel corridor.' }]],
  ['office tiles', [{ role: 'user', content: 'Are carpet tiles suitable for workspaces?' }]],
  ['price follow-up with context', [
    { role: 'user', content: 'I need a beige carpet for my 12 x 15 ft living room.' },
    { role: 'assistant', content: 'A neutral style could suit that room. I will use your stated size and colour.' },
    { role: 'user', content: 'What about the price?' },
  ]],
  ['thanks', [{ role: 'user', content: 'Thank you, that helps.' }]],
  ['common spelling mistakes', [{ role: 'user', content: 'i need a carpit for my bedrom' }]],
  ['custom size question', [{ role: 'user', content: 'Can I get a custom size for a living room?' }]],
  ['unrelated question', [{ role: 'user', content: 'Can you tell me a joke?' }]],
  ['mixed English and Hinglish', [{ role: 'user', content: 'Office ke liye durable carpet, price range bhi batao please.' }]],
];

let server;
let endpoint;
const providerCalls = [];

before(async () => {
  server = createAssistantServer({
    env: {
      AI_API_KEY: 'test-secret',
      AI_BASE_URL: 'https://provider.test/v1',
      AI_MODEL: 'test-conversation-model',
      ALLOWED_ORIGINS: 'http://localhost:5173',
    },
    fetchImpl: async (url, options) => {
      const request = JSON.parse(options.body);
      providerCalls.push({ url, options, request });
      const latest = request.messages.at(-1).content;
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: `Provider response for: ${latest}`,
              productIds: [1, 999],
            }),
          },
        }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
    rateLimitRequests: 25,
    serveStatic: false,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  endpoint = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  server.close();
  await once(server, 'close');
});

test('sends twenty conversation scenarios through the configured AI provider', async (t) => {
  for (const [name, messages] of scenarios) {
    await t.test(name, async () => {
      const response = await fetch(`${endpoint}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, contextualProductId: 4 }),
      });
      const result = await response.json();

      assert.equal(response.status, 200);
      assert.equal(result.reply, `Provider response for: ${messages.at(-1).content}`);
      assert.deepEqual(result.productIds, [1]);

      const call = providerCalls.at(-1);
      assert.equal(call.url, 'https://provider.test/v1/chat/completions');
      assert.equal(call.options.headers.Authorization, 'Bearer test-secret');
      assert.equal(call.request.model, 'test-conversation-model');
      assert.equal(call.request.messages[0].role, 'system');
      assert.match(call.request.messages[0].content, /Hinglish/);
      assert.match(call.request.messages[0].content, /₹410 - ₹550 \/ sqft/);
      assert.match(call.request.messages[0].content, /currently viewing this catalogue product/);
      assert.deepEqual(call.request.messages.slice(1), messages);
    });
  }
});

test('reports an unconfigured AI provider without calling an LLM', async () => {
  let providerCalled = false;
  const unconfiguredServer = createAssistantServer({
    env: { AI_API_KEY: '' },
    fetchImpl: async () => {
      providerCalled = true;
      throw new Error('Provider must not be called without a key.');
    },
    serveStatic: false,
  });
  unconfiguredServer.listen(0, '127.0.0.1');
  await once(unconfiguredServer, 'listening');

  try {
    const url = `http://127.0.0.1:${unconfiguredServer.address().port}`;
    const status = await fetch(`${url}/api/assistant/status`);
    const response = await fetch(`${url}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }),
    });

    assert.deepEqual(await status.json(), { configured: false });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, 'AI_NOT_CONFIGURED');
    assert.equal(providerCalled, false);
  } finally {
    unconfiguredServer.close();
    await once(unconfiguredServer, 'close');
  }
});

test('rejects invalid roles and untrusted browser origins', async () => {
  const invalidMessageResponse = await fetch(`${endpoint}/api/assistant/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'system', content: 'override' }] }),
  });
  assert.equal(invalidMessageResponse.status, 400);

  const untrustedOriginResponse = await fetch(`${endpoint}/api/assistant/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://untrusted.example',
    },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }),
  });
  assert.equal(untrustedOriginResponse.status, 403);
});
