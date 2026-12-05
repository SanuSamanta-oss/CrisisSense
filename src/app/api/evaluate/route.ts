import { NextResponse } from 'next/server';
import { getStore, runLabelledEvaluation } from '@/lib/data/store';

export async function GET() {
  const store = getStore();
  return NextResponse.json({ evaluationRuns: store.evaluationRuns });
}

export async function POST() {
  const result = runLabelledEvaluation();
  return NextResponse.json({ evaluation: result }, { status: 201 });
}
