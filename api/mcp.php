<?php
/* bernsds.com MCP server (Nov 2026). Streamable HTTP, JSON responses only, no sessions, read-only tools.
   Served at /mcp (rewrite in .htaccess) and described by /.well-known/mcp/server-card.json.
   Data is assets/site.json, built from assets/data.js: rebuild it when projects or prints change. */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id');
header('Access-Control-Expose-Headers: Mcp-Protocol-Version');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }
if ($method !== 'POST') {
  /* no server-to-client stream: say so, and point people at the card */
  http_response_code(405);
  header('Allow: POST, OPTIONS');
  header('Content-Type: application/json');
  echo json_encode(['error' => 'POST JSON-RPC to this endpoint. See https://bernsds.com/.well-known/mcp/server-card.json']);
  exit;
}

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
$site = json_decode((string) @file_get_contents(__DIR__ . '/../assets/site.json'), true) ?: [];

function out($payload, $status = 200) {
  http_response_code($status);
  header('Content-Type: application/json');
  echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  exit;
}
function ok($id, $result) { return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]; }
function err($id, $code, $msg) { return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $msg]]; }
function txt($v) {
  return ['content' => [['type' => 'text', 'text' => is_string($v) ? $v : json_encode($v, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]]];
}

$TOOLS = [
  ['name' => 'get_site_overview', 'title' => 'Site overview',
   'description' => 'Who Bernard Bannor (Berns) is, what he does, the main pages, presenting credits, community projects and how to get in touch.',
   'inputSchema' => ['type' => 'object', 'properties' => new stdClass()], 'annotations' => ['readOnlyHint' => true]],
  ['name' => 'list_work', 'title' => 'List work',
   'description' => 'List Berns\'s projects and case studies, optionally filtered by a word (client, discipline or name).',
   'inputSchema' => ['type' => 'object', 'properties' => ['query' => ['type' => 'string', 'description' => 'Optional filter, e.g. "Guardian" or "motion"']]],
   'annotations' => ['readOnlyHint' => true]],
  ['name' => 'get_project', 'title' => 'Get a project',
   'description' => 'One project by its id (from list_work): client, discipline, year, summary and the case study link.',
   'inputSchema' => ['type' => 'object', 'required' => ['id'], 'properties' => ['id' => ['type' => 'string']]],
   'annotations' => ['readOnlyHint' => true]],
  ['name' => 'list_prints', 'title' => 'List prints',
   'description' => 'The prints in the shop, with sizes and placeholder prices. The shop is not open yet.',
   'inputSchema' => ['type' => 'object', 'properties' => new stdClass()], 'annotations' => ['readOnlyHint' => true]],
  ['name' => 'get_contact', 'title' => 'Contact details',
   'description' => 'How to reach Berns for a studio enquiry or a presenting booking.',
   'inputSchema' => ['type' => 'object', 'properties' => new stdClass()], 'annotations' => ['readOnlyHint' => true]],
];

function call_tool($name, $args, $site) {
  switch ($name) {
    case 'get_site_overview':
      $keys = ['name', 'alias', 'studio', 'summary', 'location', 'url', 'email', 'instagram', 'pages', 'presenting', 'community'];
      return txt(array_intersect_key($site, array_flip($keys)));
    case 'list_work':
      $q = mb_strtolower(trim((string) ($args['query'] ?? '')));
      $list = array_values(array_filter($site['projects'] ?? [], fn($p) => $q === '' || str_contains(mb_strtolower(json_encode($p)), $q)));
      return txt($list);
    case 'get_project':
      foreach ($site['projects'] ?? [] as $p) { if ($p['id'] === ($args['id'] ?? '')) return txt($p); }
      return ['isError' => true] + txt('No project with that id. Use list_work to see the ids.');
    case 'list_prints':
      return txt(['status' => $site['shop_status'] ?? '', 'prints' => $site['prints'] ?? [], 'sizes' => $site['sizes'] ?? []]);
    case 'get_contact':
      return txt(['email' => $site['email'] ?? '', 'studio_enquiries' => 'Email with the subject "Studio enquiry"',
                  'presenting_bookings' => 'Email with the subject "Presenting booking"', 'instagram' => $site['instagram'] ?? '',
                  'page' => 'https://bernsds.com/contact/']);
  }
  return null;
}

function handle($m, $site, $TOOLS) {
  if (!is_array($m) || ($m['jsonrpc'] ?? '') !== '2.0' || !isset($m['method'])) return err($m['id'] ?? null, -32600, 'Invalid request');
  $id = $m['id'] ?? null;
  $isNote = !array_key_exists('id', $m);
  $p = $m['params'] ?? [];
  switch ($m['method']) {
    case 'initialize':
      $want = $p['protocolVersion'] ?? '';
      return ok($id, [
        'protocolVersion' => in_array($want, VERSIONS, true) ? $want : VERSIONS[1],
        'capabilities' => ['tools' => ['listChanged' => false]],
        'serverInfo' => ['name' => 'bernsds', 'title' => 'Bernard Bannor (Berns)', 'version' => '1.0.0', 'websiteUrl' => 'https://bernsds.com'],
        'instructions' => 'Read-only facts about Bernard Bannor (Berns), designer and presenter in London, and Berns Studios: work, prints, presenting, community and contact.',
      ]);
    case 'ping': return ok($id, new stdClass());
    case 'tools/list': return ok($id, ['tools' => $TOOLS]);
    case 'tools/call':
      $r = call_tool($p['name'] ?? '', is_array($p['arguments'] ?? null) ? $p['arguments'] : [], $site);
      return $r === null ? err($id, -32602, 'Unknown tool') : ok($id, $r);
  }
  if ($isNote || str_starts_with($m['method'], 'notifications/')) return null;
  return err($id, -32601, 'Method not found');
}

$in = json_decode((string) file_get_contents('php://input'), true);
if ($in === null) out(err(null, -32700, 'Parse error'), 400);

header('Mcp-Protocol-Version: ' . ($_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? VERSIONS[1]));
if (array_is_list($in) && $in) {
  $res = array_values(array_filter(array_map(fn($m) => handle($m, $site, $TOOLS), $in)));
  if (!$res) { http_response_code(202); exit; }
  out($res);
}
$res = handle($in, $site, $TOOLS);
if ($res === null) { http_response_code(202); exit; }
out($res);
