import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BD_DOC_CHECKLISTS,
  calculateBdBoardGpa,
  calculateMfsCashOut,
  convertBdLandArea,
  getChecklistProgress,
} from './bdTools';

test('calculateMfsCashOut computes accurate bKash and Nagad cash-out charges', () => {
  const bkash = calculateMfsCashOut(10000, 'bkash_app');
  assert.equal(bkash.fee, 185);
  assert.equal(bkash.totalRequired, 10185);
  assert.equal(bkash.netIfDeducted, 9815);
  assert.equal(bkash.feePerThousand, 18.5);

  const nagad = calculateMfsCashOut(2000, 'nagad_app');
  assert.equal(nagad.fee, 25);
  assert.equal(nagad.totalRequired, 2025);

  const invalid = calculateMfsCashOut(-500, 'rocket');
  assert.equal(invalid.amount, 0);
  assert.equal(invalid.fee, 0);
});

test('convertBdLandArea converts across decimal, katha, bigha, acre, and sqft accurately', () => {
  const oneAcre = convertBdLandArea(1, 'acre');
  assert.equal(oneAcre.decimal, 100);
  assert.equal(oneAcre.sqft, 43560);

  const oneBigha = convertBdLandArea(1, 'bigha');
  assert.equal(oneBigha.katha, 20);
  assert.equal(oneBigha.sqft, 14400);

  const zero = convertBdLandArea(0, 'decimal');
  assert.equal(zero.katha, 0);
  assert.equal(zero.sqft, 0);
});

test('getChecklistProgress computes completion percentage safely', () => {
  const group = BD_DOC_CHECKLISTS[0];
  const half = getChecklistProgress(
    group.items.slice(0, 2).map((i) => i.id),
    group.items,
  );
  assert.equal(half.completed, 2);
  assert.equal(half.total, group.items.length);
  assert.equal(half.percent, Math.round((2 / group.items.length) * 100));

  const empty = getChecklistProgress([], []);
  assert.deepEqual(empty, { completed: 0, total: 0, percent: 0 });
});

test('calculateBdBoardGpa handles optional 4th-subject bonus, Golden A+, and compulsory failure', () => {
  const golden = calculateBdBoardGpa([5, 5, 5, 5, 5, 5], 5);
  assert.equal(golden.gpa, 5);
  assert.equal(golden.isGoldenAPlus, true);
  assert.equal(golden.letterGrade, 'A+');

  const withBonus = calculateBdBoardGpa([5, 5, 4, 5, 5, 4], 5);
  assert.equal(withBonus.optionalBonus, 3);
  assert.equal(withBonus.gpa, 5);
  assert.equal(withBonus.isGoldenAPlus, false);

  const failed = calculateBdBoardGpa([5, 5, 0, 5, 5], 5);
  assert.equal(failed.isFailed, true);
  assert.equal(failed.gpa, 0);
  assert.equal(failed.letterGrade, 'F');
});
