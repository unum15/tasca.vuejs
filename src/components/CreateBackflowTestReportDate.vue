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
                                @change="saveTester()"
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
import dayjs from 'dayjs';
import CreateBackflowTestReport from './CreateBackflowTestReport';
import backflows from '../common/Backflows.js';
import { mapState } from 'pinia';
import { useMainStore } from '@/store';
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
            this.restoreTester();
            if(this.operator_id){
                this.$http.get('/contacts?client_id=' + this.operator_id).then(response => {
                    this.contacts = response.data;
                    this.restoreTester();
                });
            }
        },
        // Use the tester picked last time (ticket #129), else the logged in user.
        // Until the contact list loads (or while offline) the saved tester is trusted.
        restoreTester(){
            const saved = parseInt(localStorage.getItem('create_backflow_test-contact_id'));
            const known = !this.contacts.length || this.contacts.some(c => c.id === saved);
            this.contact_id = saved && known ? saved : this.user_id;
        },
        saveTester(){
            localStorage.setItem('create_backflow_test-contact_id', this.contact_id);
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
                    // An assembly comes back once per appointment at its property that day;
                    // show it once, so two rows can't post tests for the same assembly.
                    const seen = new Set();
                    bas = bas.filter(ba => !seen.has(ba.id) && seen.add(ba.id));
                    bas.map(ba => backflows.restoreLastTest(ba));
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
            return dayjs().format('YYYY-MM-DD');
        },
        ...mapState(useMainStore, {
            user_id: state => state.user.id,
            operator_id: state => state.settings.operating_company_client_id
        }),
    },
    watch:{
        operator_id(){
            this.getContacts();
        },
        user_id(){
            this.restoreTester();
        }
    }
};
</script>

