import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../flclash/My-Routing.js', import.meta.url), 'utf8');
const main = runInNewContext(script + '\nmain');

function build(nodes, groups = []) {
  const result = main({
    proxies: nodes.map(name => ({ name, type: 'ss' })),
    'proxy-groups': groups
  });
  return new Map(structuredClone(result['proxy-groups']).map(group => [group.name, group]));
}

test('source suffixes preserve US tiers, full names, and independent rate filtering', () => {
  const standard = [1, 2, 3, 4].map(n => '美国D' + n + ' · Source');
  const premium = '美国GIA [2.5] · Source';
  const cheap = '越南 [0.4] · Source';
  const groups = build([...standard, premium, cheap, '日本 [1.0]', '剩余流量 [0.1]']);
  assert.equal(groups.get('🇺🇸 美国节点').proxies[0], '🇺🇸 美国自动');
  assert.equal(groups.get('🇺🇸 美国自动').type, 'fallback');
  assert.deepEqual(groups.get('🇺🇸 美国自动').proxies, ['🇺🇸 美国普通测速', '🇺🇸 美国倍率测速']);
  assert.deepEqual(groups.get('🇺🇸 美国普通测速').proxies, standard);
  for (const tier of ['🇺🇸 美国普通测速', '🇺🇸 美国倍率测速']) {
    assert.equal(groups.get(tier).type, 'url-test');
    assert.equal(groups.get(tier).tolerance, 80);
  }
  assert.deepEqual(groups.get('🇺🇸 美国倍率测速').proxies, [premium]);
  assert.deepEqual(groups.get('💸 低倍率自动').proxies, [cheap]);
  assert.deepEqual(groups.get('🌐 其他地区自动').proxies, [cheap]);
});

test('multiple providers share US tiers without confusing rates, IDs or source labels', () => {
  const cheap = ['US01 [0.5] · A', '[0.2x] USA-2', '美國 ０.６倍', '🇺🇸 x0.8'];
  const standard = ['美国D3 · A', '美国D3 · B', 'us_003', 'United States [1.0]', 'US [02]', ...cheap];
  const premium = ['🇺🇸 GIA [3]', 'USA01 2X', '[×2.5] US West', '美国 倍率：3', 'US 5倍 专线'];
  const other = ['Busan', 'AUS', 'RUSSIA', '日本 · USA'];
  const groups = build([...premium, ...standard, ...other]);
  assert.deepEqual(groups.get('🇺🇸 美国普通测速').proxies, standard);
  assert.deepEqual(groups.get('🇺🇸 美国倍率测速').proxies, premium);
  assert.deepEqual(groups.get('💸 低倍率自动').proxies, [cheap[1], cheap[0], cheap[2], cheap[3]]);
  assert.equal(groups.get('🇯🇵 日本自动').tolerance, 50);
});

test('a single US tier uses a speed test directly and empty regions still reject', () => {
  for (const nodes of [['美国 West', 'US02'], ['美国 [2.5]', 'US 2x']]) {
    const groups = build(nodes);
    const auto = groups.get('🇺🇸 美国自动');
    assert.equal(auto.type, 'url-test');
    assert.equal(auto.tolerance, 80);
    assert.deepEqual(auto.proxies, nodes);
    assert.equal(groups.get('🇺🇸 美国节点').proxies[0], '🇺🇸 美国自动');
    assert.equal(groups.has('🇺🇸 美国普通测速'), false);
    assert.equal(groups.has('🇺🇸 美国倍率测速'), false);
  }
  assert.deepEqual(build(['日本']).get('🇺🇸 美国节点').proxies, ['REJECT']);
});

test('rate tags survive different placements and optional merge suffixes', () => {
  const standard = ['[0.5] USA 01', 'US 02 · 1x', '🇺🇸 03 · 0.8倍 · B'];
  const premium = ['US 04 · 2x', '【2.5】美国 05 · C', 'US [3.0] Premium'];
  const groups = build([...standard, ...premium]);
  assert.deepEqual(groups.get('🇺🇸 美国普通测速').proxies, standard);
  assert.deepEqual(groups.get('🇺🇸 美国倍率测速').proxies, premium);
  assert.deepEqual(groups.get('💸 低倍率自动').proxies, [standard[0], standard[2]]);
});

test('a mixed bypass selector can be reused without a cycle through the main group', () => {
  const bypass = '🎯 绕过代理';
  const groups = build(['美国D3'], [
    { name: bypass, type: 'select', proxies: ['DIRECT', 'Manual'] },
    { name: 'Manual', type: 'select', proxies: ['美国D3'] }
  ]);
  assert.deepEqual(groups.get(bypass).proxies, ['DIRECT', 'Manual']);
  assert.ok(groups.get('Google').proxies.includes(bypass));
  assert.ok(groups.get('Manual').proxies.includes('🇺🇸 美国节点'));
  assert.ok(!groups.get('🇺🇸 美国节点').proxies.includes(bypass));
  assert.ok(groups.get('🇺🇸 美国节点').proxies.includes('DIRECT'));
});

test('dynamic airport groups match region level and disappear when an airport is removed', () => {
  const bypass = '🎯 绕过代理';
  const initialNodes = [
    '🇭🇰 香港01 · PaoluzX',
    '🇺🇸 美国01 · PaoluzX',
    '🇯🇵 日本01 · iKuuu',
    '剩余流量 100GB · EmptySub'
  ];
  const initialConfig = main({
    proxies: initialNodes.map(name => ({ name, type: 'ss' })),
    'proxy-groups': [
      { name: bypass, type: 'select', proxies: ['DIRECT', 'Manual'] },
      { name: 'Manual', type: 'select', proxies: initialNodes }
    ]
  });
  const initial = new Map(structuredClone(initialConfig['proxy-groups']).map(group => [group.name, group]));

  assert.equal(initial.has('✈️ PaoluzX节点'), true);
  assert.equal(initial.has('✈️ iKuuu节点'), true);
  assert.equal(initial.has('✈️ EmptySub节点'), false);
  // Sorted by region display order (US before HK), with hidden auto test group first and cycle-safe DIRECT exit.
  assert.deepEqual(initial.get('✈️ PaoluzX节点').proxies, [
    '✈️ PaoluzX自动',
    '🇺🇸 美国01 · PaoluzX',
    '🇭🇰 香港01 · PaoluzX',
    'DIRECT'
  ]);
  assert.equal(initial.get('✈️ PaoluzX自动').type, 'url-test');
  assert.equal(initial.get('✈️ PaoluzX自动').hidden, true);
  // Available alongside region groups inside business selectors, before bypass.
  const googleProxies = initial.get('Google').proxies;
  assert.ok(googleProxies.includes('✈️ PaoluzX节点'));
  assert.ok(googleProxies.includes('✈️ iKuuu节点'));
  assert.ok(googleProxies.indexOf('✈️ iKuuu节点') < googleProxies.indexOf(bypass));

  // Remove iKuuu and re-apply even on an already-processed config: old airport groups must disappear.
  const updatedConfig = main({
    ...initialConfig,
    proxies: initialConfig.proxies.filter(proxy => !proxy.name.includes('iKuuu'))
  });
  const updated = new Map(structuredClone(updatedConfig['proxy-groups']).map(group => [group.name, group]));
  assert.equal(updated.has('✈️ PaoluzX节点'), true);
  assert.equal(updated.has('✈️ iKuuu节点'), false);
  assert.equal(updated.has('✈️ iKuuu自动'), false);
  assert.equal(updated.get('Google').proxies.includes('✈️ iKuuu节点'), false);

  // Subscriptions without airport suffixes create no airport groups.
  const plain = build(['🇺🇸 美国01', '🇯🇵 日本01']);
  assert.equal([...plain.keys()].some(name => name.startsWith('✈️ ')), false);
});

test('re-applying main is idempotent and preserves Google exceptions, DNS and icons', () => {
  const input = {
    proxies: [
      { name: '🇺🇸 美国D1 · PaoluzX', type: 'ss' },
      { name: '🇯🇵 日本01 [0.5] · iKuuu', type: 'ss' }
    ],
    'proxy-groups': [
      { name: '海外 AI', type: 'select', proxies: ['🇺🇸 美国D1 · PaoluzX'] },
      { name: '谷歌 FCM', type: 'select', proxies: ['DIRECT'] },
      { name: '♻️ 自动选择', type: 'url-test', proxies: ['🇺🇸 美国D1 · PaoluzX', '🇯🇵 日本01 [0.5] · iKuuu'] }
    ],
    rules: [
      'DOMAIN-SUFFIX,openai.com,海外 AI',
      'DOMAIN-SUFFIX,mtalk.google.com,谷歌 FCM',
      'GEOSITE,google,海外 AI',
      'MATCH,海外 AI'
    ]
  };
  const first = structuredClone(main(structuredClone(input)));
  const second = structuredClone(main(structuredClone(first)));
  assert.deepEqual(second, first);

  const exceptions = first['rule-providers']['my-routing-google-exceptions'];
  assert.deepEqual(exceptions.payload, ['DOMAIN-SUFFIX,openai.com', 'DOMAIN-SUFFIX,mtalk.google.com']);
  assert.ok(first.dns.nameserver.every(url => url.endsWith('#♻️ 自动选择')));
  const groups = new Map(first['proxy-groups'].map(group => [group.name, group]));
  assert.ok(groups.get('✈️ PaoluzX节点').icon.endsWith('05icon/rocket.png'));
  assert.ok(groups.get('✈️ iKuuu节点').icon.endsWith('05icon/rocket.png'));
});

test('unified AI group uses MetaCubeX ruleset with proper precedence and protects AI 服务', () => {
  const result = structuredClone(main({
    proxies: [{ name: '🇺🇸 美国D1 · PaoluzX', type: 'ss' }],
    'proxy-groups': [
      { name: '🔷 AI 服务', type: 'select', proxies: ['🇺🇸 美国D1 · PaoluzX'] }
    ],
    rules: [
      'DOMAIN-SUFFIX,ai.azure.com,🔷 AI 服务',
      'GEOSITE,google,🔷 AI 服务'
    ]
  }));
  const groups = new Map(result['proxy-groups'].map(group => [group.name, group]));
  assert.equal(groups.get('AI')['default-selected'], '🇺🇸 美国节点');
  assert.ok(groups.get('AI').icon.endsWith('04ProxySoft/chatgpt(1).png'));
  assert.ok(groups.get('🔷 AI 服务').icon.endsWith('04ProxySoft/chatgpt(1).png'));

  const aiProvider = result['rule-providers']['my-routing-ai'];
  assert.equal(aiProvider.format, 'yaml');
  assert.ok(aiProvider.url.endsWith('/category-ai-!cn.yaml'));
  assert.deepEqual(
    result['rule-providers']['my-routing-google-exceptions'].payload,
    ['DOMAIN-SUFFIX,ai.azure.com']
  );

  // Dedicated service routes must precede broad AI, which must precede broad Google.
  const idx = rule => result.rules.findIndex(r => r.includes(rule));
  assert.ok(idx('RULE-SET,my-routing,X / Grok / Cursor') < idx('RULE-SET,my-routing-ai,AI'));
  assert.ok(idx('RULE-SET,my-routing-github,GitHub') < idx('RULE-SET,my-routing-ai,AI'));
  assert.ok(idx('RULE-SET,my-routing-muse,Muse') < idx('RULE-SET,my-routing-ai,AI'));
  assert.ok(idx('DOMAIN,jetski-webchannel.googleapis.com,AI') < idx('GEOSITE,google'));
  assert.ok(idx('RULE-SET,my-routing-ai,AI') < idx('GEOSITE,google'));
});
