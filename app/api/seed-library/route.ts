import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET() {
  let librarySeeds: any[] = [];
  let configured = false;

  if (supabaseUrl && supabaseAnonKey) {
    configured = true;
    try {
      const sb = createClient(supabaseUrl, supabaseAnonKey);
      const { data } = await sb
        .from('seed_library')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      librarySeeds = (data || []).map((row: any) => ({
        id: row.id,
        title: row.title || 'Community seed',
        seed: row.seed,
        edition: row.edition,
        version: row.version,
        spawn: 'Community submitted',
        confidence: 'Community',
        tags: row.tags || [],
        whyMatches: row.description || 'Shared by the SeedFinder community.',
        sources: row.source_url ? [{ title: 'Submitted by community', website: 'seedfinder community', url: row.source_url, evidence: 'Community-submitted seed.' }] : [],
        notes: 'Verify in-game before long-term play.',
      }));
    } catch {
      librarySeeds = [];
    }
  }

  return NextResponse.json({ seeds: librarySeeds, configured });
}
