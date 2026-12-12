import moment from 'moment';

export default {
    passed(item) {
        let passed = null;
        switch(item.backflow_type.backflow_super_type.name){
            case 'DC':
                passed = item.reading_1 >= 1 && item.reading_2 >= 1;
                break;
            case 'PVB':
                passed=item.reading_1 >= 1 && item.reading_2 >= 1;
                break;
            case 'RP':
                passed=(item.reading_1  >= 2) && (item.reading_2 - item.reading_1 >= 3);
                break;
        }
        return passed;
    },
    // Fill a quick test results row from its newest report when that report is
    // still open. Remembering the report and today's test means later edits
    // update them instead of posting a new report or test on every page load.
    // Reports come newest first and tests oldest first (see the API models).
    restoreLastTest(ba) {
        const report = ba.backflow_test_reports?.[0];
        if (!report || report.submitted_date != null) {
            return;
        }
        ba.backflow_test_report_id = report.id;
        const tests = report.backflow_tests || [];
        if (!tests.length) {
            return;
        }
        const last_test = tests[tests.length - 1];
        ba.reading_1 = last_test.reading_1;
        ba.reading_2 = last_test.reading_2;
        ba.reading_notes = last_test.notes;
        ba.include_pdf = true;
        // A test from an earlier day stays as it was; editing today makes a new one.
        if (moment(last_test.tested_on).isSame(moment(), 'day')) {
            ba.test_id = last_test.id;
        }
    },
};
