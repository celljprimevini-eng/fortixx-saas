import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Mantém o Supabase acordado. No plano grátis o projeto é pausado depois de
 * ~7 dias sem uso — foi o que derrubou o site entre set e dez/2026. A Vercel
 * chama esta rota 1x por dia (vercel.json → crons) e ela faz uma leitura
 * mínima no banco.
 *
 * Se CRON_SECRET estiver configurada na Vercel, a própria Vercel manda
 * `Authorization: Bearer <CRON_SECRET>` e qualquer outra chamada é recusada.
 * Sem ela, a rota fica aberta — só conta linhas, não devolve dado nenhum.
 */
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const { error } = await createAdminClient()
    .from('tenants')
    .select('id', { count: 'exact', head: true });

  if (error) {
    console.error('[keepalive] banco não respondeu:', error.message);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
