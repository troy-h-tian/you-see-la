// A small stand-in for PostgREST and Supabase Storage for the end-to-end tests that `npm run
// db:test` runs on its throwaway Postgres. Each request becomes SQL run as anon in psql, and an
// "ERROR: PTxxx" becomes that HTTP status, as PostgREST does.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

export const psqlArgs = process.env.OWNER_E2E_PSQL?.split(' ').filter(Boolean);
/** describe, when db:test provides the database, and describe.skip otherwise. */
export const describeWithDatabase = psqlArgs ? describe : describe.skip;

export function sql(
  statement: string,
  role: 'anon' | 'postgres' = 'anon',
): string {
  const prefix = role === 'anon' ? 'set role anon; ' : '';
  return execFileSync(
    psqlArgs![0]!,
    [
      ...psqlArgs!.slice(1),
      '-X',
      '-q',
      '-t',
      '-A',
      '-v',
      'ON_ERROR_STOP=1',
      '-v',
      'VERBOSITY=verbose',
      '-c',
      `${prefix}${statement}`,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

const literal = (value: unknown) => {
  if (value === null || value === undefined) return 'null';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const tag = `q${randomUUID().replace(/-/g, '')}`;
  return `$${tag}$${text}$${tag}$`;
};

const JSONB_ARGS = new Set(['p_hours', 'p_periods']);

/** Just enough of PostgREST for the owner page and the app. */
export const postgrest: typeof fetch = async (input, init) => {
  const url = new URL(String(input));
  const respond = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  try {
    const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(url.pathname);
    if (rpc) {
      const name = rpc[1]!;
      const args = JSON.parse(String(init?.body ?? '{}')) as Record<
        string,
        unknown
      >;
      const list = Object.entries(args)
        .map(
          ([key, value]) =>
            `${key} => ${literal(value)}${JSONB_ARGS.has(key) ? '::jsonb' : ''}`,
        )
        .join(', ');
      const out = sql(
        `select coalesce(to_jsonb(r), 'null') from (select public.${name}(${list})) s(r)`,
      );
      return respond(200, JSON.parse(out || 'null'));
    }
    const upload = /^\/storage\/v1\/object\/owner-photos\/(.+)$/.exec(
      url.pathname,
    );
    if (upload) {
      sql(
        `insert into storage.objects (bucket_id, name) values ('owner-photos', ${literal(upload[1])})`,
      );
      return respond(200, { Key: `owner-photos/${upload[1]}` });
    }
    if (url.pathname === '/rest/v1/public_shops') {
      return respond(
        200,
        JSON.parse(
          sql(
            `select coalesce(json_agg(p order by p.id), '[]') from public.public_shops p`,
          ),
        ),
      );
    }
    return respond(404, { message: 'not in this stand-in' });
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? error);
    const match = /ERROR:\s+(\w{5}):\s+(.*)/.exec(stderr);
    const code = match?.[1] ?? 'XX000';
    const status = code.startsWith('PT')
      ? Number(code.slice(2))
      : code === '42501'
        ? 403
        : 400;
    return respond(status, { code, message: match?.[2]?.trim() ?? stderr });
  }
};
