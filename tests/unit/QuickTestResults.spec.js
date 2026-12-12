import moment from 'moment';
import Backflow from '@/common/Backflows.js';
import CreateBackflowTestReport from '@/components/CreateBackflowTestReport.vue';

// Ticket #129: the Quick Test Results pages created duplicate backflow tests.

const today = moment().format('YYYY-MM-DD');

function assembly(report) {
  return { id: 7, backflow_test_reports: report ? [report] : [] };
}

describe('Backflow.restoreLastTest', () => {
  it('remembers today\'s last test, so the next edit updates it', () => {
    const ba = assembly({
      id: 30, submitted_date: null,
      backflow_tests: [
        { id: 40, reading_1: 1, reading_2: 2, notes: 'old', tested_on: today },
        { id: 41, reading_1: 3, reading_2: 4, notes: 'new', tested_on: today },
      ],
    });
    Backflow.restoreLastTest(ba);
    expect(ba).toMatchObject({
      backflow_test_report_id: 30, test_id: 41,
      reading_1: 3, reading_2: 4, reading_notes: 'new', include_pdf: true,
    });
  });

  it('does not reuse a test from an earlier day', () => {
    const yesterday = moment().subtract(1, 'day').format('YYYY-MM-DD');
    const ba = assembly({
      id: 30, submitted_date: null,
      backflow_tests: [{ id: 41, reading_1: 3, reading_2: 4, tested_on: yesterday }],
    });
    Backflow.restoreLastTest(ba);
    expect(ba.backflow_test_report_id).toBe(30);
    expect(ba.reading_1).toBe(3);
    expect(ba.test_id).toBeUndefined();
  });

  it('keeps an open report that has no tests yet, so no second report is made', () => {
    const ba = assembly({ id: 30, submitted_date: null, backflow_tests: [] });
    Backflow.restoreLastTest(ba);
    expect(ba.backflow_test_report_id).toBe(30);
    expect(ba.test_id).toBeUndefined();
  });

  it('leaves a submitted report alone', () => {
    const ba = assembly({
      id: 30, submitted_date: '2026-01-01',
      backflow_tests: [{ id: 41, reading_1: 3, tested_on: today }],
    });
    Backflow.restoreLastTest(ba);
    expect(ba.backflow_test_report_id).toBeUndefined();
    expect(ba.test_id).toBeUndefined();
  });

  it('never uses the assembly id as the test id', () => {
    const ba = assembly({
      id: 30, submitted_date: null,
      backflow_tests: [{ id: 41, tested_on: today }],
    });
    Backflow.restoreLastTest(ba);
    expect(ba.test_id).not.toBe(ba.id);
  });
});

describe('CreateBackflowTestReport saving', () => {
  // Call the component's methods on a plain object with a fake API whose
  // responses arrive only when the test lets them.
  function setup(row) {
    const calls = [];
    let next_id = 100;
    const respond = () => new Promise(resolve => setTimeout(() => resolve({ data: { data: { id: next_id++ } } }), 5));
    const ctx = {
      my_backflow_assemblies: [row],
      pending_saves: {},
      contact_id: 5,
      today,
      passed: () => true,
      $http: {
        post: (url, body) => { calls.push(['post', url, { ...body }]); return respond(); },
        patch: (url, body) => { calls.push(['patch', url, { ...body }]); return respond(); },
      },
    };
    Object.entries(CreateBackflowTestReport.methods).forEach(([name, fn]) => { ctx[name] = fn.bind(ctx); });
    return { ctx, calls };
  }

  it('two quick edits on a new row make one report and one test', async () => {
    const row = { id: 7, reading_1: 2 };
    const { ctx, calls } = setup(row);
    ctx.saveAPI(0);
    row.reading_2 = 5; // changed before the first save's responses came back
    ctx.saveAPI(0);
    await ctx.pending_saves[7];

    expect(calls.map(c => c[0] + ' ' + c[1])).toEqual([
      'post /backflow_test_report',
      'post /backflow_test',
      'patch /backflow_test/101',
    ]);
    expect(calls[2][2]).toMatchObject({ reading_1: 2, reading_2: 5, backflow_test_report_id: 100 });
  });

  it('a reloaded row updates its restored test instead of posting a new one', async () => {
    const row = assembly({
      id: 30, submitted_date: null,
      backflow_tests: [{ id: 41, reading_1: 3, reading_2: 4, tested_on: today }],
    });
    Backflow.restoreLastTest(row);
    const { ctx, calls } = setup(row);
    row.reading_2 = 6;
    ctx.saveAPI(0);
    await ctx.pending_saves[7];

    expect(calls.map(c => c[0] + ' ' + c[1])).toEqual(['patch /backflow_test/41']);
  });
});
