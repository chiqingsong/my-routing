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
  const primary = '美国D3 · Source';
  const standard = '美国D2 · Source';
  const premium = '美国GIA [2.5] · Source';
  const cheap = '越南 [0.4] · Source';
  const groups = build([primary, standard, premium, cheap, '日本 [1.0]', '剩余流量 [0.1]']);
  assert.equal(groups.get('🇺🇸 美国节点').proxies[0], '🇺🇸 美国自动');
  assert.deepEqual(groups.get('🇺🇸 美国自动').proxies, [primary, '🇺🇸 美国普通测速', '🇺🇸 美国倍率测速']);
  assert.deepEqual(groups.get('🇺🇸 美国普通测速').proxies, [standard]);
  assert.deepEqual(groups.get('🇺🇸 美国倍率测速').proxies, [premium]);
  assert.deepEqual(groups.get('💸 低倍率自动').proxies, [cheap]);
  assert.deepEqual(groups.get('🌐 其他地区自动').proxies, [cheap]);
});

test('unknown US labels still get an automatic selector', () => {
  const groups = build(['美国 West']);
  assert.equal(groups.get('🇺🇸 美国自动').type, 'url-test');
  assert.equal(groups.get('🇺🇸 美国节点').proxies[0], '🇺🇸 美国自动');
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
