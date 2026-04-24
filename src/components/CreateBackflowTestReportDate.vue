<template>
    <div>
        <TopMenu></TopMenu>
        <main>
            <b-container>
                <b-row>
                    <b-col>
                        <b-form-group label="Date">
                            <b-form-input
                              type="date"
                              @change="getBackflowAssemblies()"
                              v-model="date"
                            >
                            </b-form-input>
                        </b-form-group>
                    </b-col>
                    <b-col>
                        <b-form-group label="Tester">
                            <b-form-select
                                v-model="contact_id"
                                :options="contacts"
                                value-field="id"
                                text-field="name"
                            >
                            </b-form-select>
                        </b-form-group>
                    </b-col>
                </b-row>
            </b-container>
            <CreateBackflowTestReport
                :backflow_assemblies="backflow_assemblies"
                :property_data="true"
                :contact_id="contact_id"
            >
            </CreateBackflowTestReport>
            <b-button @click="$router.push('/backflow_test_reports')">Done</b-button>
        </main>
    </div>
</template>
<script>
import TopMenu from './TopMenu';
import moment from 'moment';
import CreateBackflowTestReport from './CreateBackflowTestReport';
import { mapState } from 'vuex';
export default {
    name: 'CreateBackflowTestReportDate',
    components: {
        'TopMenu': TopMenu,
        'CreateBackflowTestReport': CreateBackflowTestReport
    },
    props: {
    },
    data () {
        return {
            date: null,
            backflow_assemblies: [],
            contact_id: null,
            contacts: [],
        };
    },
    created () {
        if(localStorage.getItem('create_backflow_test-date')) {
            this.date = localStorage.getItem('create_backflow_test-date')
        }
        else {
            this.date=this.today;
        }
        if(window.navigator.onLine){
            this.getBackflowAssemblies();
        }
        else{
            if(localStorage.getItem('create_backflow_test-backflow_assemblies')) {
                this.backflow_assemblies = JSON.parse(localStorage.getItem('create_backflow_test-backflow_assemblies'))
            }
        }
        this.getContacts()
    },
    methods: {
        getContacts(){
            if(this.operator_id){
                this.$http.get('/contacts?client_id=' + this.operator_id).then(response => {
                    this.contacts = response.data;
                });
                this.contact_id = this.user_id
            }
        },
        getBackflowAssemblies(){
            if(this.date){
                this.$http.get('/backflow_assemblies?includes=backflow_size,backflow_type,backflow_manufacturer,backflow_model,backflow_super_type,backflow_type.backflow_super_type.backflow_valves,backflow_test_reports,backflow_test_reports.backflow_tests,property&active=1&recent_reports=30&test_date=' + this.date).then(response => {
                    let bas = response.data.data;
                    bas.sort( (a, b) => {
                        if ( a.sort_order < b.sort_order ){
                            return -1;
                        }
                        if ( a.sort_order > b.sort_order ){
                            return 1;
                        }
                        if ( a.property?.name < b.property?.name ){
                            return -1;
                        }
                        if ( a.property?.name > b.property?.name ){
                            return 1;
                        }
                        if ( a.placement < b.placement ){
                            return -1;
                        }
                        if ( a.placement > b.placement ){
                            return 1;
                        }
                        return 0;
                    });
                    bas.map(ba => {
                        if(ba.backflow_test_reports.length){
                            if((ba.backflow_test_reports[0].submitted_date==null)&&(ba.backflow_test_reports[0].backflow_tests.length)){
                                let last_test = ba.backflow_test_reports[0].backflow_tests[ba.backflow_test_reports[0].backflow_tests.length-1];
                                ba.reading_1 = last_test.reading_1;
                                ba.reading_2 = last_test.reading_2;
                                ba.reading_notes = last_test.notes;
                                ba.backflow_test_report_id = ba.backflow_test_reports[0].id;
                                ba.include_pdf = true
                            }
                        }
                    });
                    this.backflow_assemblies = bas;
                    localStorage.setItem('create_backflow_test-date', this.date)
                    localStorage.setItem('create_backflow_test-backflow_assemblies', JSON.stringify(this.backflow_assemblies))
                 });
            }
            else{
                this.backflow_assemblies = [];
            }
        },
    },
    computed:{
        today() {
            return moment().format('YYYY-MM-DD');
        },
        ...mapState({
            user_id: state => state.user.id,
            operator_id: state => state.settings.operating_company_client_id
        }),
    },
    watch:{
        operator_id(){
            this.getContacts();
        },
        user_id(){
            this.contact_id = this.user_id
        }
    }
};
</script>

