import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(Buffer.from(bytes), { type: 'buffer' });

  let sheetName = workbook.SheetNames[0];
  if (workbook.SheetNames.includes('Project Plan')) sheetName = 'Project Plan';

  const worksheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: false }) as string[][];

  const headers = (rawRows[0] || [])
    .map((h, i) => ({ index: i, label: String(h || `Column ${i + 1}`).trim() }))
    .filter((h) => h.label);

  const suggestions: Record<string, number | null> = {
    program: null, wave: null, phase: null, milestone: null, group: null, deliverable: null,
  };

  headers.forEach(({ index, label }) => {
    const l = label.toLowerCase();
    if (!suggestions.program && (l.includes('program') || l.includes('project') || l.includes('methodology'))) suggestions.program = index;
    else if (!suggestions.wave && l.includes('wave')) suggestions.wave = index;
    else if (!suggestions.phase && l.includes('phase')) suggestions.phase = index;
    else if (!suggestions.milestone && l.includes('milestone')) suggestions.milestone = index;
    else if (!suggestions.group && (l.includes('group') || l.includes('workstream'))) suggestions.group = index;
    else if (!suggestions.deliverable && (l.includes('deliverable') || l.includes('task') || l.includes('activity'))) suggestions.deliverable = index;
  });

  return NextResponse.json({ headers, suggestions, sheetName });
}
