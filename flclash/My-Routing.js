// FlClash 会把原始订阅配置传入 main，脚本修改后再返回。
const main = (config) => {
  const vpnOutbound = 'VPN-Direct';
  const vpnGroup = 'Company-VPN';
  config.proxies = (config.proxies ?? []).filter(proxy => proxy.name !== vpnOutbound);
  // Keep rule-provider IDs stable. A route can use a remote rule set or an inline payload.
  const usRegion = '🇺🇸 美国';
  const usSelector = usRegion + '节点';
  const originalGroups = (config['proxy-groups'] ?? []).filter(group => group.name !== vpnGroup);
  const paoluz = originalGroups.find(group => /(?:^|\s)PAOLUZ$/i.test(group.name))?.name;
  // A merged subscription may offer extra exits in its bypass selector.
  const isDirectOnly = group =>
    group.type === 'select' && group.proxies?.length === 1 && group.proxies[0] === 'DIRECT' &&
    !group.use?.length && !group['include-all'] && !group['include-all-proxies'] && !group['include-all-providers'];
  const bypass = originalGroups.find(group =>
    /绕过代理\s*$/.test(group.name) && group.type === 'select' && group.proxies?.includes('DIRECT')
  )?.name;
  const originalYouTube = originalGroups.find(group => group.name === 'YouTube');
  const youtubeRules = 'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/YouTube/YouTube.list';
  const googleGroup = 'Google';
  const metaCubeXRules = 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/';
  const gameRules = 'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/06ff293e02565adceef9aa92321efa2603f68f32/Clash/Ruleset/';
  const routes = [
    { name: 'X / Grok / Cursor', id: 'my-routing', file: 'X&Grok&Cursor.list', preferred: usSelector },
    { name: 'YouTube', id: 'my-routing-youtube', url: youtubeRules, preferred: originalYouTube ? undefined : paoluz, existing: originalYouTube },
    { name: googleGroup, preferred: usSelector },
    { name: 'GitHub', id: 'my-routing-github', file: 'GitHub.list', preferred: usSelector },
    { name: 'Siri', id: 'my-routing-siri', file: 'Siri.list', preferred: usSelector },
    {
      name: 'Instagram', id: 'my-routing-instagram', url: metaCubeXRules + 'instagram.yaml',
      format: 'yaml', preferred: usSelector, additionalRules: ['DOMAIN-SUFFIX,instagr.am,Instagram']
    },
    {
      name: 'Muse', id: 'my-routing-muse', preferred: usSelector,
      payload: [
        'DOMAIN-SUFFIX,muse.ai',
        'DOMAIN-SUFFIX,meta.ai',
        'DOMAIN-SUFFIX,metaaivm.com',
        'DOMAIN-SUFFIX,metaaiusercontent.com',
        'DOMAIN-SUFFIX,ecto1usercontent.com',
        'DOMAIN-SUFFIX,meta-agents-apps.workers.dev'
      ]
    },
    {
      name: 'Threads', id: 'my-routing-threads', preferred: usSelector,
      payload: ['DOMAIN-SUFFIX,threads.com', 'DOMAIN-SUFFIX,threads.net']
    },
    {
      name: 'WhatsApp', id: 'my-routing-whatsapp', url: metaCubeXRules + 'whatsapp.yaml',
      format: 'yaml', preferred: usSelector, additionalRules: ['DOMAIN-SUFFIX,whatsapp.biz,WhatsApp']
    },
    { name: 'Telegram SG', id: 'telegram-sg', file: 'TelegramSG.list', preferred: '🇸🇬 新加坡节点' },
    { name: 'Telegram US', id: 'telegram-us', file: 'TelegramUS.list', preferred: usSelector },
    { name: 'Telegram EU', id: 'telegram-eu', file: 'TelegramEU.list', preferred: '🇩🇪 德国节点' },
    {
      name: 'US Brokers', preferred: usSelector,
      sources: [
        { id: 'my-routing-ibkr', file: 'IBKR.list' },
        { id: 'my-routing-schwab', url: 'https://raw.githubusercontent.com/forecho/broker-rules/main/Source/broker/schwab.conf' }
      ]
    },
    { name: 'Non-US Brokers', id: 'non-us-brokers', file: 'Non-US-Brokers.list', preferred: 'DIRECT' },
    { name: 'Steam', id: 'my-routing-steam', url: gameRules + 'Steam.list', preferred: paoluz ?? usSelector },
    { name: 'Epic', id: 'my-routing-epic', url: gameRules + 'Epic.list', preferred: bypass ?? 'DIRECT' }
  ];
  // Multiple rule sources can share a single selector.
  const ruleRoutes = routes.flatMap(route =>
    route.sources ? route.sources.map(source => ({ ...source, name: route.name })) : [route]
  );
  const base = 'https://raw.githubusercontent.com/chiqingsong/my-routing/main/rules/';
  const names = routes.map(route => route.name);

  // 保留机场原有策略组，只替换本脚本管理的同名组，避免重复添加。
  const groups = originalGroups.filter(group => !names.includes(group.name));

  // Custom service selectors can pick a region, a node, or DIRECT.
  const choices = [...new Set([
    ...(config.proxies || []).map(proxy => proxy.name),
    'DIRECT' // 直连选项；如果订阅没有提供节点，则只剩此选项。
  ])];
  // Keep the catch-all region last so it only gets nodes unmatched by all named regions.
  const regions = [
    ['🇭🇰 香港', /香港|Hong[ -]?Kong|\bHK\b|🇭🇰/i],
    ['🇹🇼 台湾', /台湾|台灣|Taiwan|\bTW\b|🇹🇼/i],
    ['🇯🇵 日本', /日本|Japan|\bJP\b|🇯🇵/i],
    ['🇰🇷 韩国', /韩国|韓國|Korea|\bKR\b|🇰🇷/i],
    ['🇸🇬 新加坡', /新加坡|Singapore|\bSG\b|🇸🇬/i],
    [usRegion, /美国|美國|🇺🇸|(?:^|[^a-z])(?:United[ _-]+States|USA?)(?![a-z])/i],
    ['🇲🇾 马来西亚', /马来西亚|馬來西亞|Malaysia|\bMY\b|🇲🇾/i],
    ['🇩🇪 德国', /德国|德國|Germany|\bDE\b|🇩🇪/i],
    ['🇳🇱 荷兰', /荷兰|荷蘭|Netherlands|\bNL\b|🇳🇱/i],
    ['🇬🇧 英国', /英国|英國|United Kingdom|Britain|\b(?:UK|GB)\b|🇬🇧/i],
    ['🌐 其他地区', null]
  ];
  const lowRate = '💸 低倍率';
  const selectorLabels = [...regions.map(([name]) => name), lowRate];
  const regionNames = selectorLabels.map(name => name + '节点');
  const displayOrder = [usRegion, '🇯🇵 日本', '🇸🇬 新加坡', '🇹🇼 台湾', '🇭🇰 香港'];
  const displayRegions = [
    ...displayOrder.map(name => regions.find(region => region[0] === name)),
    ...regions.filter(([name]) => !displayOrder.includes(name))
  ];
  const displayRegionNames = displayRegions.map(([name]) => name + '节点');
  displayRegionNames.push(lowRate + '节点');
  const nodeRanks = new Map();
  const regionNodes = new Map();
  const proxyNodeNames = config.proxies
    .filter(proxy => !['direct', 'reject', 'dns', 'pass'].includes(proxy.type))
    .map(proxy => proxy.name);
  const infoLabel = /剩余流量|流量剩余|流量重置|距离下次重置|套餐到期|到期时间|官网地址|订阅地址|Traffic Left|Expire Date/i;
  // Explicit rates and bracketed decimals may appear anywhere. Bare integers
  // only count in trailing bracket tags, never in node IDs such as US01.
  const readRate = label => {
    const rate = label.match(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)\s*(?:[x×]|倍(?:率)?)(?![a-z0-9])/i)
      ?? label.match(/(?:^|[^a-z0-9.])(?:[x×]|倍率\s*[:=]?)\s*(\d+(?:\.\d+)?)(?![a-z0-9.])/i)
      ?? label.match(/[\[【]\s*(\d+\.\d+)\s*[\]】]/)
      ?? label.match(/\[\s*(0|[1-9]\d*)\s*\]$/);
    return rate ? Number(rate[1]) : undefined;
  };
  // Match the original label, but always pass the full subscription name to Mihomo.
  const labels = new Map();
  const rates = new Map();
  const airportNodes = new Map();
  for (const node of proxyNodeNames) {
    const parts = node.normalize('NFKC').trim().split(/\s+·\s+/);
    let airport;
    if (parts.length > 1 && readRate(parts[parts.length - 1]) === undefined) {
      airport = parts.pop();
    }
    const label = parts.join(' · ');
    if (infoLabel.test(label)) continue;
    labels.set(node, label);
    const rate = readRate(label);
    if (rate !== undefined) rates.set(node, rate);
    if (airport) {
      if (!airportNodes.has(airport)) airportNodes.set(airport, []);
      airportNodes.get(airport).push(node);
    }
  }
  const nodeNames = [...labels.keys()];
  for (const [rank, [name, pattern]] of displayRegions.entries()) {
    const nodes = nodeNames.filter(node => pattern ? pattern.test(labels.get(node)) : !nodeRanks.has(node));
    regionNodes.set(name, nodes);
    for (const node of nodes) {
      if (!nodeRanks.has(node)) nodeRanks.set(node, rank);
    }
  }

  // Rate is independent of geography. Untagged nodes have no known multiplier.
  const discounted = nodeNames.filter(node => rates.has(node) && rates.get(node) < 1);
  regionNodes.set(lowRate, discounted.sort((a, b) => rates.get(a) - rates.get(b)));

  const usStandardAuto = usRegion + '普通测速';
  const usMultiplierAuto = usRegion + '倍率测速';
  const legacyRegionNames = regionNames.map(name => name.slice(name.indexOf(' ') + 1));
  const autoNames = selectorLabels.map(name => name + '自动');
  const managedRegionNames = new Set([
    ...regionNames, ...legacyRegionNames, ...autoNames, usStandardAuto, usMultiplierAuto
  ]);
  const airportPrefix = '✈️ ';
  const isManagedAirport = name => /^✈️ .+(?:节点|自动)$/.test(name);
  const isManagedGroup = name => managedRegionNames.has(name) || isManagedAirport(name);
  const healthCheck = {
    url: 'https://www.gstatic.com/generate_204',
    interval: 300, timeout: 5000, lazy: true, 'expected-status': 204, hidden: true
  };
  const autoGroups = [];
  const regionGroups = selectorLabels.map(name => {
    const nodes = regionNodes.get(name);
    const selector = name + '节点';
    // Keep empty regions selectable without routing their traffic elsewhere.
    if (!nodes.length) return { name: selector, type: 'select', proxies: ['REJECT'] };

    const automatic = name + '自动';
    if (name === usRegion) {
      const standard = [];
      const multiplier = [];
      // Treat unmarked nodes as standard, regardless of provider or node ID.
      for (const node of nodes) {
        if ((rates.get(node) ?? 1) > 1) multiplier.push(node);
        else standard.push(node);
      }
      const speedTest = { ...healthCheck, type: 'url-test', tolerance: 80 };
      if (standard.length && multiplier.length) {
        autoGroups.push(
          { ...speedTest, name: usStandardAuto, proxies: standard },
          { ...speedTest, name: usMultiplierAuto, proxies: multiplier },
          { ...healthCheck, name: automatic, type: 'fallback', proxies: [usStandardAuto, usMultiplierAuto] }
        );
      } else {
        autoGroups.push({ ...speedTest, name: automatic, proxies: nodes });
      }
    } else {
      autoGroups.push({ ...healthCheck, name: automatic, type: 'url-test', proxies: nodes, tolerance: 50 });
    }
    return { name: selector, type: 'select', proxies: [automatic, ...nodes] };
  });
  // Dynamic per-airport selectors at the same level as region groups; removed airports disappear automatically.
  const airportGroups = [...airportNodes.entries()].map(([airport, nodes]) => {
    const sorted = [...nodes].sort((a, b) => (nodeRanks.get(a) ?? Infinity) - (nodeRanks.get(b) ?? Infinity));
    const selector = airportPrefix + airport + '节点';
    const automatic = airportPrefix + airport + '自动';
    autoGroups.push({ ...healthCheck, name: automatic, type: 'url-test', proxies: sorted, tolerance: 50 });
    return { name: selector, type: 'select', proxies: [automatic, ...sorted] };
  });
  const airportNames = airportGroups.map(group => group.name);
  const displayGroupNames = [...displayRegionNames, ...airportNames];
  const businessGroups = [
    ...routes.map(route => route.existing ?? {
      name: route.name, type: 'select',
      proxies: route.preferred && !isManagedGroup(route.preferred) && !choices.includes(route.preferred)
        ? [route.preferred, ...choices]
        : [...choices]
    }),
    ...groups.filter(group => !isManagedGroup(group.name))
  ];
  config['proxy-groups'] = [
    ...businessGroups.map(group => {
      // Hide media selectors without removing their rules or changing their targets.
      if (['🌍 国外媒体', '🎬 Netflix', '🎬 DisneyPlus'].includes(group.name)) {
        group = { ...group, hidden: true };
      }
      // Keep fixed DIRECT/REJECT wrappers and automatic test groups unchanged.
      const previous = (group.proxies || []).filter(name => !isManagedGroup(name));
      const fixed = previous.length === 1 && ['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS'].includes(previous[0]);
      if (group.type !== 'select' || fixed || group.name === bypass) return group;
      const preferred = routes.find(route => route.name === group.name)?.preferred ??
        (group.name === paoluz ? usSelector : undefined);
      const sortedNodes = previous.filter(name => nodeRanks.has(name))
        .sort((a, b) => nodeRanks.get(a) - nodeRanks.get(b));
      const rest = previous.filter(name => !nodeRanks.has(name));
      return {
        ...group,
        // Display order is independent of the default used by a fresh selector.
        'default-selected': preferred ?? group['default-selected'] ?? previous[0] ?? regionNames[0],
        proxies: [...new Set([...displayGroupNames, ...sortedNodes, ...rest])]
      };
    }),
    ...regionGroups,
    ...airportGroups,
    ...autoGroups
  ];

  // Keep existing providers and refresh managed remote lists every 24 hours.
  const providers = { ...(config['rule-providers'] || {}) };
  for (const route of ruleRoutes) {
    if (!route.id) continue;
    if (route.payload) {
      providers[route.id] = { type: 'inline', behavior: 'classical', payload: route.payload };
      continue;
    }
    const format = route.format ?? 'text';
    providers[route.id] = {
      type: 'http', behavior: 'classical', format,
      url: route.url ?? base + route.file,
      path: './ruleset/' + route.id + (format === 'yaml' ? '.yaml' : '.list'),
      interval: 86400
    };
  }
  const googleExceptionsId = 'my-routing-google-exceptions';
  const googleGeosite = 'GEOSITE,google';
  const scopedGoogle = 'AND,((' + googleGeosite + '),(NOT,((RULE-SET,' + googleExceptionsId + '))))';
  const protectedTargets = new Set(['DIRECT']);
  for (const proxy of config.proxies || []) {
    if (proxy.type === 'direct') protectedTargets.add(proxy.name);
  }
  for (const group of originalGroups) {
    if (/海外\s*AI|(?:谷歌|google)\s*FCM/i.test(group.name) || isDirectOnly(group)) {
      protectedTargets.add(group.name);
    }
  }

  // Replace the airport's broad Google rule and remove previously injected rules on reapplication.
  const ids = new Set(ruleRoutes.map(route => route.id).filter(Boolean));
  const additionalRules = new Set(ruleRoutes.flatMap(route => route.additionalRules ?? []));
  const originalRules = (config.rules || []).filter(rule => {
    if (additionalRules.has(rule) || rule === scopedGoogle + ',' + googleGroup) return false;
    const [type, value] = rule.split(',').map(part => part.trim());
    return !(type === 'RULE-SET' && ids.has(value)) &&
      !(type === 'GEOSITE' && value?.toLowerCase() === 'google');
  });
  // Let the airport's existing AI, FCM and direct domain rules handle their own destinations.
  const exceptions = new Set();
  const domainTypes = new Set(['DOMAIN', 'DOMAIN-SUFFIX', 'DOMAIN-KEYWORD', 'DOMAIN-WILDCARD', 'DOMAIN-REGEX']);
  for (const rule of originalRules) {
    const [type, value, target] = rule.split(',').map(part => part.trim());
    if (domainTypes.has(type) && value && protectedTargets.has(target)) {
      exceptions.add(type + ',' + value);
    }
  }
  if (exceptions.size) {
    providers[googleExceptionsId] = { type: 'inline', behavior: 'classical', payload: [...exceptions] };
  } else {
    delete providers[googleExceptionsId];
  }
  config['rule-providers'] = providers;
  config.rules = [
    ...ruleRoutes.flatMap(route => [
      ...(route.additionalRules ?? []),
      route.id
        ? 'RULE-SET,' + route.id + ',' + route.name
        : (exceptions.size ? scopedGoogle : googleGeosite) + ',' + route.name
    ]),
    ...originalRules
  ];
  // Reuse an automatic selector only when every candidate is a concrete proxy.
  // Never resolve proxy endpoints through this group: that would create a dependency loop.
  const dnsNodeSet = new Set(proxyNodeNames);
  let dnsGroup = config['proxy-groups'].find(group =>
    /自动选择|auto[ -]?select/i.test(group.name) && group.type === 'url-test' &&
    !group['include-all'] && !group['include-all-proxies'] &&
    !group['include-all-providers'] && !(group.use || []).length &&
    (group.proxies || []).length > 0 &&
    group.proxies.every(name => dnsNodeSet.has(name))
  );
  // Reuse a previously generated provider-only or empty selector on repeated runs.
  dnsGroup = dnsGroup || config['proxy-groups'].find(group =>
    /^🌐 DNS 自动选择(?: \d+)?$/.test(group.name) && (
      (group.type === 'url-test' && group['exclude-type'] === 'direct|reject' &&
        (group.use || []).length > 0 &&
        group.use.every(name => Object.prototype.hasOwnProperty.call(config['proxy-providers'] || {}, name)) &&
        (group.proxies || []).every(name => dnsNodeSet.has(name))) ||
      (!proxyNodeNames.length && !Object.keys(config['proxy-providers'] || {}).length &&
        group.type === 'select' && JSON.stringify(group.proxies) === '["REJECT"]')
    )
  );
  if (!dnsGroup) {
    // Provider-only subscriptions can also supply nodes to the dedicated selector.
    const providerNames = Object.keys(config['proxy-providers'] || {});
    let name = '🌐 DNS 自动选择';
    const occupied = new Set([...config['proxy-groups'].map(group => group.name), ...proxyNodeNames]);
    for (let suffix = 2; occupied.has(name); suffix++) name = '🌐 DNS 自动选择 ' + suffix;
    dnsGroup = proxyNodeNames.length || providerNames.length ? {
      name, type: 'url-test', proxies: [...new Set(proxyNodeNames)],
      ...(providerNames.length ? { use: providerNames, 'exclude-type': 'direct|reject' } : {}),
      url: 'https://www.gstatic.com/generate_204',
      interval: 300, timeout: 5000, tolerance: 50, lazy: true,
      'expected-status': 204
    } : { name, type: 'select', proxies: ['REJECT'] };
    config['proxy-groups'].push(dnsGroup);
  }
  const directDoH = [
    'https://dns.alidns.com/dns-query#DIRECT',
    'https://doh.pub/dns-query#DIRECT'
  ];
  // Keep the subscription's listener and Fake-IP compatibility filters.
  // Resolve proxy endpoints directly to avoid a DNS/proxy dependency loop.
  config.dns = {
    ...(config.dns || {}),
    enable: true, ipv6: false, 'prefer-h3': false,
    'use-hosts': true, 'use-system-hosts': true, 'respect-rules': false,
    'enhanced-mode': 'fake-ip', 'fake-ip-range': '198.18.0.1/16',
    'default-nameserver': ['223.5.5.5', '119.29.29.29'],
    'proxy-server-nameserver': [...directDoH],
    'proxy-server-nameserver-policy': {},
    nameserver: [
      'https://1.1.1.1/dns-query#' + dnsGroup.name,
      'https://8.8.8.8/dns-query#' + dnsGroup.name
    ],
    'nameserver-policy': {
      'geosite:cn': [...directDoH]
    },
    // Use local DoH when a direct connection needs the destination IP.
    'direct-nameserver': [...directDoH], 'direct-nameserver-follow-policy': true,
    // Clear inherited resolver paths that could bypass this policy.
    fallback: [], 'fallback-filter': {}
  };

  // Keep this outbound out of shared selectors. Local added rules can opt into it.
  config.proxies.push({
    name: vpnOutbound,
    type: 'direct',
    'interface-name': '以太网 2'
  });
  config['proxy-groups'].push({
    name: vpnGroup,
    type: 'select',
    proxies: [vpnOutbound]
  });
  // Bypass is a manual choice only. Keep it out of automatic checks and fallback tiers.
  if (bypass) {
    // A path such as bypass -> manual selection -> region cannot point back to bypass.
    const membersByGroup = new Map(config['proxy-groups'].map(group => [group.name, group.proxies ?? []]));
    const reachable = new Set([bypass]);
    for (const name of reachable) {
      for (const member of membersByGroup.get(name) ?? []) {
        if (membersByGroup.has(member)) reachable.add(member);
      }
    }
    const selectors = new Set([...names, ...regionNames, ...airportNames, vpnGroup]);
    for (const group of config['proxy-groups']) {
      if (group.type !== 'select' || !selectors.has(group.name)) continue;
      const exit = reachable.has(group.name) ? 'DIRECT' : bypass;
      const members = (group.proxies ?? []).filter(member => member !== bypass && member !== exit);
      const index = names.includes(group.name) ? displayGroupNames.length : members.length;
      group.proxies = [...members.slice(0, index), exit, ...members.slice(index)];
      if (group['default-selected'] === bypass) group['default-selected'] = exit;
    }
  }
  // Recover hostnames from supported connections and use them as the outbound destination.
  config.sniffer = {
    enable: true,
    'force-dns-mapping': true,
    'parse-pure-ip': true,
    'override-destination': true,
    sniff: {
      HTTP: { ports: [80, '8080-8880'], 'override-destination': true },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] }
    },
    'skip-domain': ['Mijia Cloud', '+.push.apple.com']
  };
  // Resolve relative icon paths against lige47's library.
  const iconBase = 'https://raw.githubusercontent.com/lige47/lige_icon/main/icon/';
  const groupIcons = [
    [/^X \/ Grok \/ Cursor$/i, '04ProxySoft/grok.png'],
    [/^YouTube$/i, '04ProxySoft/Youtube.png'],
    [/^Google$/i, '04ProxySoft/google.png'],
    [/^GitHub$/i, '04ProxySoft/github.png'],
    [/^Siri$/i, '03CNSoft/siri.png'],
    [/^Instagram$/i, '04ProxySoft/instagram.png'],
    [/^Muse$/i, '04ProxySoft/Muse.png'],
    [/^Threads$/i, '04ProxySoft/Threads.png'],
    [/^WhatsApp$/i, '04ProxySoft/whatsapp.png'],
    [/Telegram|电报/i, '04ProxySoft/telegram.png'],
    [/^US Brokers$/i, 'https://www.interactivebrokers.com/images/web/favicons/home-screen-icon-192x192.png'],
    [/^Non-US Brokers$/i, '04ProxySoft/longbridge.png'],
    [/PAOLUZ/i, '05icon/rocket.png'],
    [/海外\s*AI/i, '04ProxySoft/chatgpt(1).png'],
    [/微软/, '03CNSoft/microsoft.png'],
    [/苹果/, '03CNSoft/apple.png'],
    [/Steam/i, '03CNSoft/steam.png'],
    [/^Epic$/i, '04ProxySoft/epic.png'],
    [/谷歌\s*FCM/i, '04ProxySoft/google(1).png'],
    [/广告/, '05icon/ad.png'],
    [/屏蔽/, '05icon/blacklist.png'],
    [/绕过代理/, '05icon/direct.png'],
    [/漏网之鱼/, '05icon/yu.png'],
    [/自动选择/, '05icon/lightning.png'],
    [/^Company-VPN$/i, '05icon/wangluo.png'],
    [/国外媒体/, '05icon/quanqiu.png'],
    [/Netflix/i, '04ProxySoft/netflix.png'],
    [/Disney/i, '04ProxySoft/disney.png'],
    [/香港(?:节点|自动)$/, '01Country/Hongkong.png'],
    [/台湾(?:节点|自动)$/, '01Country/taiwan.png'],
    [/日本(?:节点|自动)$/, '01Country/Japan(1).png'],
    [/韩国(?:节点|自动)$/, '01Country/Korea.png'],
    [/新加坡(?:节点|自动)$/, '01Country/singapore.png'],
    [/美国(?:节点|自动|普通测速|倍率测速)$/, '01Country/US.png'],
    [/马来西亚(?:节点|自动)$/, '01Country/Malaysia.png'],
    [/德国(?:节点|自动)$/, '01Country/Germany.png'],
    [/荷兰(?:节点|自动)$/, '01Country/Netherlands.png'],
    [/英国(?:节点|自动)$/, '01Country/UnitedKingdom.png'],
    [/其他地区(?:节点|自动)$/, '05icon/quanqiu.png'],
    [/低倍率(?:节点|自动)$/, '05icon/liuliang.png'],
    [/^✈️ .+(?:节点|自动)$/, '05icon/rocket.png']
  ];
  for (const group of config['proxy-groups']) {
    const match = groupIcons.find(([pattern]) => pattern.test(group.name));
    if (match) group.icon = match[1].startsWith('https://') ? match[1] : iconBase + match[1];
  }
  return config;
};
