<template>
    <div>
        
        <b-table
            small
            striped
            hover
            :items="my_backflow_assemblies"
            :fields="fields"
            responsive
            style="text-align:left;"
        >
            <template v-slot:cell(notes)="data">
                <img :src="data.value ? detailsIcon : detailsGrayIcon" v-b-tooltip.hover.bottomleft :title="data.value" fluid alt="details" style="margin-left:5px;width:25px;" @click="editNotes(data.item)" />
            </template>
            <template v-slot:cell(serial_number)="data">
                <a :href="'/backflow_assembly/'+data.item.id">
                    {{ data.value }}
                </a>
            </template>
            <template v-slot:cell(test_1)="data">
                <b-form-input
                  type="number"
                  step="0.1"
                  min="0"
                  max="11"
                  v-model="data.item.reading_1"
                  @change="save(data.item.id)"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(test_2)="data">
                <b-form-input
                  type="number"
                  step="0.1"
                  min="0"
                  max="11"
                  v-model="data.item.reading_2"
                  @change="save(data.item.id)"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(reading_notes)="data">
                <b-form-input
                  type="text"
                  v-model="data.item.reading_notes"
                  @change="save(data.item.id)"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(actions)="data">
                <img src="@/assets/new.png" v-b-tooltip.hover.bottomleft title="New Test" @click="newTest(data.item.id)" fluid alt="+" style="width:20px;cursor:pointer;" />
                <a v-if="data.item.backflow_test_report_id" :href="'/backflow_test_report/'+data.item.backflow_test_report_id" target="edit_report" >
                    <img src="@/assets/edit.png" v-b-tooltip.hover.bottomleft title="Edit Test" fluid alt="edit" style="margin-left:5px;width:25px;" />
                </a>
            </template>
            <template v-slot:cell(pdf)="data">
                <b-form-checkbox v-model="data.item.include_pdf" />
            </template>
        </b-table>
        <div>
            <b-form-radio-group v-model="use.single">
                <b-form-radio :value="true">
                    <span>All Reports as One PDF</span>
                </b-form-radio>
                <b-form-radio :value="false">
                    <span>All Reports as a Separate PDF</span>
                </b-form-radio>
            </b-form-radio-group>
            <b-form-checkbox v-model="use.client">Client name in filename</b-form-checkbox>
            <b-form-checkbox v-model="use.property">Property name in filename</b-form-checkbox>
            <b-button @click="pdf">PDF</b-button>
            <b-button @click="pdfTag">PDF Tag</b-button>
        </div>
    </div>
</template>
<script>
import moment from 'moment';
import backflows from '../common/Backflows.js';
import ApiDocuments from '../mixins/ApiDocuments.js';
import detailsIcon from '@/assets/details.png';
import detailsGrayIcon from '@/assets/details-gray.png';
export default {
    name: 'CreateBackflowTestReport',
    mixins: [ApiDocuments],
    props: {
        backflow_assemblies: {required: 'true'},
        property_data: {default: false},
        contact_id: {required: 'true'}
    },
    data () {
        return {
            detailsIcon,
            detailsGrayIcon,
            my_backflow_assemblies: [],
            tests: [],
            fields: [
                    {
                        key: 'use',
                        label: 'Use',
                        sortable: true
                    },
                    {
                        key: 'placement',
                        label: 'Placement',
                        sortable: true
                    },
                    {
                        key: 'notes',
                        label: 'Notes',
                        sortable: false
                    },
                    {
                        key: 'backflow_type.name',
                        label: 'Type',
                        sortable: true
                    },
                    {
                        key: 'backflow_manufacturer.name',
                        label: 'Mfg',
                        sortable: true
                    },
                    {
                        key: 'backflow_size.name',
                        label: 'Size',
                        sortable: true
                    },
                    {
                        key: 'backflow_model.name',
                        label: 'Model',
                        sortable: true
                    },
                    {
                        key: 'serial_number',
                        label: 'SN',
                        sortable: true
                    },
                    {
                        key: 'sort_order',
                        label: 'Sort',
                        sortable: true
                    },
                    {
                        key: 'test_1',
                        label: 'Test 1, RV, or Air',
                        sortable: false
                    },
                    {
                        key: 'test_2',
                        label: 'Test 2, 3, or Check',
                        sortable: false
                    },
                    {
                        key: 'reading_notes',
                        label: 'Notes',
                        sortable: false
                    },
                    {
                        key: 'actions',
                        label: 'Actions',
                        sortable: false
                    },
                    {
                        key: 'pdf',
                        label: 'PDF',
                        sortable: false
                    }
                ],
                property_fields : [
                    {
                        key: 'property.name',
                        label: 'Property',
                        sortable: true
                    },
                    {
                        key: 'property.address1',
                        label: 'Address',
                        sortable: true
                    },
                ],
                saving: false,
                use: {
                  client: true,
                  property: true,
                  single: true,
                }
        };
    },
    created () {
        window.addEventListener('online', this.saveFromDBI, false);
        this.pending_saves = {}; // assembly id => promise of its last save (not reactive)
        this.my_backflow_assemblies=this.backflow_assemblies;
        this.passed = backflows.passed // shared code between here and EditBackflowTestReport;
        if(this.property_data){
            this.fields = this.property_fields.concat(this.fields);
        }
    },
    methods: {
        save (id) {
            const index = this.getIndexById(id)
            if(window.navigator.onLine){
                this.saveAPI(index)
            }
            else{
                this.saveDBI(index)
            }
        },
        saveAPI (index) {
            // Run each row's saves one after another: a change made before the first
            // POST returns must update that report and test, not create another (#129).
            const id = this.my_backflow_assemblies[index].id;
            const previous = this.pending_saves[id] || Promise.resolve();
            this.pending_saves[id] = previous.catch(() => {}).then(() => this.saveReportAndTest(index));
        },
        async saveReportAndTest (index) {
            let item = this.my_backflow_assemblies[index]
            if(!item.backflow_test_report_id){
                const results = await this.$http.post('/backflow_test_report',{backflow_assembly_id: item.id, backflow_installed_to_code: true, 'report_date': this.today});
                this.my_backflow_assemblies[index].backflow_test_report_id = results.data.data.id;
            }
            await this.saveTest(index);
        },
        saveTest (index){
            let item = this.my_backflow_assemblies[index];
            let passed = this.passed(item);
            let test = {
                backflow_test_report_id: item.backflow_test_report_id,
                contact_id: this.contact_id,
                reading_1: item.reading_1,
                reading_2: item.reading_2,
                notes: item.reading_notes,
                tested_on: this.today,
                passed: passed
            };
            if(!item.test_id){
                return this.$http.post('/backflow_test',test)
                    .then((results) => {
                        this.my_backflow_assemblies[index].test_id = results.data.data.id;
                    });
            }
            else{
                return this.$http.patch('/backflow_test/' + item.test_id, test);
            }
        },
        async saveDBI (index) {
            let item = this.my_backflow_assemblies[index];
            if(!item.backflow_test_report_id && !item.backflow_test_report_id_local){
                item.backflow_test_report_id_local = await this.$store.dispatch('saveCall',{method: 'post', url: '/backflow_test_report', payload: {backflow_assembly_id: item.id, backflow_installed_to_code: true, 'report_date': this.today}, index})
            }
            let passed = this.passed(item);
            let test = {
                backflow_test_report_id: item.backflow_test_report_id,
                contact_id: this.contact_id,
                reading_1: item.reading_1,
                reading_2: item.reading_2,
                notes: item.reading_notes,
                tested_on: this.today,
                passed: passed
            };
            if(!item.test_id){
                if(!item.id_local) {
                    item.id_local = await this.$store.dispatch('saveCall',{method: 'post', url: '/backflow_test', payload: test, index})
                }
                else {
                    await this.$store.dispatch('updateCall',{id: item.id_local, method: 'post', url: '/backflow_test', payload: test, index})
                }
            }
            else{
                await this.$store.dispatch('saveCall',{method: 'patch', url: '/backflow_test/' + item.test_id, payload: test, index})
            }
        },
        async saveFromDBI (){
            if(this.saving){
                return
            }
            this.saving = true;
            const calls = await this.$store.dispatch('getCalls');
            let response
            for(let x = 0; x < calls.length; x++){
                let call = calls[x]
                switch (call.method){
                    case 'patch' :
                        try {
                            this.$http.patch(call.url, call.payload)
                        }
                        finally{
                            await this.$store.dispatch('deleteCall', call.id)                                    
                        }
                        break;
                    case 'post' :
                        switch (call.url){
                            case '/backflow_test_report':
                                try {
                                    response = await this.$http.post(call.url, call.payload)
                                    this.my_backflow_assemblies[call.index].backflow_test_report_id = response.data.data.id;
                                }
                                finally{
                                    await this.$store.dispatch('deleteCall', call.id)                                    
                                }
                                break
                            case '/backflow_test':
                                call.payload.backflow_test_report_id = call.payload.backflow_test_report_id ?? this.my_backflow_assemblies[call.index]?.backflow_test_report_id
                                try {
                                    response = await this.$http.post(call.url, call.payload)                 
                                }
                                finally{
                                    await this.$store.dispatch('deleteCall', call.id)                                    
                                }
                                break
                        }
                        break
                }
            }
            this.saving = false
        },
        edit(id){
            let edit_route = this.$router.resolve({name: 'EditBackflowTestReport', query: {backflow_test_report_id: id}});
            window.open(edit_route.href, '_blank');
        },
        newTest (id){
            const index = this.getIndexById(id)
            this.my_backflow_assemblies[index].test_id = null;
            this.my_backflow_assemblies[index].id_local = null;
            this.my_backflow_assemblies[index].reading_1 = null;
            this.my_backflow_assemblies[index].reading_2 = null;
            this.my_backflow_assemblies[index].reading_notes = null;
        },
        editNotes (item){
            let notes = prompt('Edit Notes',item.notes);
            if(notes!=null){
                this.$http.patch('/backflow_assembly/' + item.id, {notes});
            }
        },
        getIndexById (id){
            return this.my_backflow_assemblies.findIndex(b => b.id == id)
        },
        pdf(){
            const path = '/backflow_test_reports/pdf?use_client=' + this.use.client + '&use_property=' + this.use.property;
            const assemblies = this.my_backflow_assemblies.filter(a => a.include_pdf && a.backflow_test_report_id);
            if(this.use.single || !assemblies.length){
                // One PDF with every report (also reports when there is nothing to print)
                this.openApiDocumentFor(path, 'backflow_test_report_id', assemblies.map(a => a.backflow_test_report_id), 'backflow_pdf');
            }
            else {
                // One PDF (and window) per report
                assemblies.map(a => {
                    this.openApiDocumentFor(path, 'backflow_test_report_id', [a.backflow_test_report_id], `backflow-${a.id}`);
                })
            }
        },
        pdfTag(){
            const ids = this.my_backflow_assemblies.filter(a => a.include_pdf).map(a => a.id);
            this.openApiDocumentFor('/backflow_assemblies/tags/pdf?use_client=' + this.use.client + '&use_property=' + this.use.property, 'backflow_assembly_id', ids, 'backflow_tag_pdf');
        },
    },
    computed:{
        today() {
            return moment().format('YYYY-MM-DD');
        },
    },
    watch: {
        backflow_assemblies(){
            this.my_backflow_assemblies=this.backflow_assemblies;
        },
    }
};
</script>

