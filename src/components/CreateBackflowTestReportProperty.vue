<template>
    <div>
        <TopMenu></TopMenu>
        <main>
            <b-container>
                <b-row>
                    <b-col>
                        <b-form-group label="Client">
                         <el-select v-model="client_id" filterable placeholder="Select Client" @change="getProperties();">
                            <el-option
                              v-for="client in clients"
                              :key="client.id"
                              :label="client.name"
                              :value="client.id">
                            </el-option>
                          </el-select>
                        </b-form-group>
                    </b-col>
                    <b-col>
                        <b-form-group label="Property">
                            <b-form-select
                                v-model="property_id"
                                @change="getBackflowAssemblies()"
                                :options="properties"
                                value-field="id"
                                text-field="name"
                            >
                            </b-form-select>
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
                :contact_id="contact_id"
            >
            </CreateBackflowTestReport>
            <b-button @click="$router.push('/backflow_test_reports')">Done</b-button>
        </main>
    </div>
</template>
<script>
import TopMenu from './TopMenu';
import CreateBackflowTestReport from './CreateBackflowTestReport';
import backflows from '../common/Backflows.js';
import { mapState } from 'pinia';
import { useMainStore } from '@/store';
export default {
    name: 'CreateBackflowTestReportProperty',
    components: {
        'TopMenu': TopMenu,
        'CreateBackflowTestReport': CreateBackflowTestReport
    },
    props: {
    },
    data () {
        return {
            client_id: null,
            property_id: null,
            clients: [],
            contact_id: null,
            contacts: [],
            properties: [],
            backflow_assemblies: []
        };
    },
    created () {
        if(window.navigator.onLine){
            this.$http.get('/clients?backflow_only=true').then(response => {
                this.clients = response.data.data;
                localStorage.setItem('create_backflow_test-clients', JSON.stringify(this.clients))
            });
        }
        else{
            if(localStorage.getItem('create_backflow_test-clients')){
                this.clients = JSON.parse(localStorage.getItem('create_backflow_test-clients'))
            }
        }
        if(localStorage.getItem('create_backflow_test-client_id')){
            this.client_id = parseInt(localStorage.getItem('create_backflow_test-client_id'))
            if(window.navigator.onLine){
                this.getProperties()
            }
            else {
                if(localStorage.getItem('create_backflow_test-properties')){
                    this.properties = JSON.parse(localStorage.getItem('create_backflow_test-properties'))
                }
            }
            if(localStorage.getItem('create_backflow_test-property_id')) {
                this.property_id = parseInt(localStorage.getItem('create_backflow_test-property_id'))
                if(window.navigator.onLine){
                    this.getBackflowAssemblies()
                }
                else{
                    if(localStorage.getItem('create_backflow_test-backflow_assemblies')) {
                        this.backflow_assemblies = JSON.parse(localStorage.getItem('create_backflow_test-backflow_assemblies'))
                    }
                }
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
        getProperties() {
          this.backflow_assemblies = [];
          if(this.client_id){
            this.$http.get('/properties?client_id=' + this.client_id).then(response => {
              this.properties = response.data
              localStorage.setItem('create_backflow_test-properties', JSON.stringify(this.properties))
              localStorage.setItem('create_backflow_test-client_id', this.client_id)
              if(this.properties.length == 1){
                 this.property_id= this.properties[0].id;
                 this.getBackflowAssemblies();
              }
            })
          }
          else{
            this.properties = []
          }
        },
        getBackflowAssemblies(){
            if(this.property_id){
                this.$http.get('/backflow_assemblies?includes=backflow_size,backflow_type,backflow_manufacturer,backflow_model,backflow_super_type,backflow_type.backflow_super_type.backflow_valves,backflow_test_reports,backflow_test_reports.backflow_tests&active=1&recent_reports=30&property_id=' + this.property_id).then(response => {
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
                    bas.map(ba => backflows.restoreLastTest(ba));
                    this.backflow_assemblies = bas;
                    localStorage.setItem('create_backflow_test-property_id', this.property_id)
                    localStorage.setItem('create_backflow_test-backflow_assemblies', JSON.stringify(this.backflow_assemblies))
                 });
            }
            else{
                this.backflow_assemblies = [];
            }
        },
    },
    computed:{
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

