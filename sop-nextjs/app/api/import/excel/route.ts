import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import pool from '@/lib/db';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const mappingStr = formData.get('mapping') as string;
  const folderId = formData.get('folder_id') as string | null;

  let mapping = { program: 0, wave: 1, phase: 2, milestone: 3, group: 4, deliverable: 5 };
  if (mappingStr) {
    try { mapping = { ...mapping, ...JSON.parse(mappingStr) }; } catch { /* use defaults */ }
  }

  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(Buffer.from(bytes), { type: 'buffer' });

  let sheetName = workbook.SheetNames[0];
  if (workbook.SheetNames.includes('Project Plan')) sheetName = 'Project Plan';

  const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    header: 1, defval: '', raw: false,
  }) as string[][];

  if (rawRows.length < 2) return NextResponse.json({ error: 'Excel file is empty or has only headers' }, { status: 400 });

  const dataRows = rawRows.slice(1);
  const counts = { program: 0, wave: 0, phase: 0, milestone: 0, group: 0, deliverable: 0 };
  const errors: string[] = [];
  const lastSeen: Record<string, { value: string; id: string | null }> = {
    program: { value: '', id: null }, wave: { value: '', id: null },
    phase: { value: '', id: null }, milestone: { value: '', id: null }, group: { value: '', id: null },
  };
  const orderCounters: Record<string, number> = {};
  const nextOrder = (key: string) => { orderCounters[key] = (orderCounters[key] || 0) + 1; return orderCounters[key]; };

  const insertEntity = async (name: string, type: string, parentId: string | null, fId: string | null, order: number) => {
    const r = await pool.query(
      `INSERT INTO entities (name, entity_type, parent_id, folder_id, has_overview, has_accelerators, order_index, created_by)
       VALUES ($1, $2, $3, $4, TRUE, TRUE, $5, 'excel_import') RETURNING id`,
      [name.trim(), type, parentId, fId, order]
    );
    return r.rows[0].id as string;
  };

  for (let ri = 0; ri < dataRows.length; ri++) {
    const row = dataRows[ri] as unknown as Record<number, string>;
    const rP = String(row[mapping.program] || '').trim();
    const rW = String(row[mapping.wave] || '').trim();
    const rPh = String(row[mapping.phase] || '').trim();
    const rM = String(row[mapping.milestone] || '').trim();
    const rG = String(row[mapping.group] || '').trim();
    const rD = String(row[mapping.deliverable] || '').trim();

    if (!rP && !rW && !rPh && !rM && !rG && !rD) continue;

    try {
      if (rP && rP !== lastSeen.program.value) {
        const id = await insertEntity(rP, 'entity', null, folderId || null, nextOrder('root'));
        lastSeen.program = { value: rP, id };
        lastSeen.wave = { value: '', id: null }; lastSeen.phase = { value: '', id: null };
        lastSeen.milestone = { value: '', id: null }; lastSeen.group = { value: '', id: null };
        counts.program++;
      }
      if (rW && rW !== lastSeen.wave.value) {
        if (!lastSeen.program.id) { errors.push(`Row ${ri + 2}: Wave "${rW}" has no Program parent.`); continue; }
        const id = await insertEntity(rW, 'entity', lastSeen.program.id, null, nextOrder(lastSeen.program.id!));
        lastSeen.wave = { value: rW, id };
        lastSeen.phase = { value: '', id: null }; lastSeen.milestone = { value: '', id: null }; lastSeen.group = { value: '', id: null };
        counts.wave++;
      }
      if (rPh && rPh !== lastSeen.phase.value) {
        const pid = lastSeen.wave.id || lastSeen.program.id;
        if (!pid) { errors.push(`Row ${ri + 2}: Phase "${rPh}" has no parent.`); continue; }
        const id = await insertEntity(rPh, 'entity', pid, null, nextOrder(pid));
        lastSeen.phase = { value: rPh, id };
        lastSeen.milestone = { value: '', id: null }; lastSeen.group = { value: '', id: null };
        counts.phase++;
      }
      if (rM && rM !== lastSeen.milestone.value) {
        const pid = lastSeen.phase.id || lastSeen.wave.id || lastSeen.program.id;
        if (!pid) { errors.push(`Row ${ri + 2}: Milestone "${rM}" has no parent.`); continue; }
        const id = await insertEntity(rM, 'entity', pid, null, nextOrder(pid));
        lastSeen.milestone = { value: rM, id };
        lastSeen.group = { value: '', id: null };
        counts.milestone++;
      }
      if (rG && rG !== lastSeen.group.value) {
        const pid = lastSeen.milestone.id || lastSeen.phase.id || lastSeen.wave.id || lastSeen.program.id;
        if (!pid) { errors.push(`Row ${ri + 2}: Group "${rG}" has no parent.`); continue; }
        const id = await insertEntity(rG, 'entity', pid, null, nextOrder(pid));
        lastSeen.group = { value: rG, id };
        counts.group++;
      }
      if (rD) {
        const pid = lastSeen.group.id || lastSeen.milestone.id || lastSeen.phase.id || lastSeen.wave.id || lastSeen.program.id;
        if (!pid) { errors.push(`Row ${ri + 2}: Deliverable "${rD}" has no parent.`); continue; }
        await insertEntity(rD, 'task', pid, null, nextOrder(pid));
        counts.deliverable++;
      }
    } catch (e: unknown) {
      errors.push(`Row ${ri + 2}: ${(e as Error).message}`);
    }
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return NextResponse.json({ message: 'Import complete', imported: total, levels: counts, errors });
}
