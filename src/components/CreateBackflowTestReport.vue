<template>
    <div>
        
        <b-table
            small
            striped
            hover
            :items="my_backflow_assemblies"
            :fields="fields"
            responsive
        >
            <template v-slot:cell(notes)="data">
                <img :src="require('@/assets/' + ( data.value ? 'details.png' : 'details-gray.png'))" v-b-tooltip.hover.bottomleft :title="data.value" fluid alt="details" style="margin-left:5px;width:25px;" @click="editNotes(data.item)" />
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
                  @change="save(data.index)"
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
                  @change="save(data.index)"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(reading_notes)="data">
                <b-form-input
                  type="text"
                  v-model="data.item.reading_notes"
                  @change="save(data.index)"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(actions)="data">
                <img src="@/assets/new.png" v-b-tooltip.hover.bottomleft title="New Test" @click="newTest(data.index)" fluid alt="+" style="width:20px;cursor:pointer;" />
                <a v-if="data.item.backflow_test_report_id" :href="'/backflow_test_report/'+data.item.backflow_test_report_id" target="edit_report" >
                    <img src="@/assets/edit.png" v-b-tooltip.hover.bottomleft title="Edit Test" fluid alt="edit" style="margin-left:5px;width:25px;" />
                </a>
            </template>
        </b-table>
    </div>
</template>
<script>
import moment from 'moment';
import backflows from '../common/Backflows.js';
import { mapState } from 'vuex';
export default {
    name: 'CreateBackflowTestReport',
    props: {
        backflow_assemblies: {required: 'true'},
        property_data: {default: false}
    },
    data () {
        return {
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
        };
    },
    created () {
        window.addEventListener('online', this.saveFromDBI, false);
        this.my_backflow_assemblies=this.backflow_assemblies;
        this.passed = backflows.passed // shared code between here and EditBackflowTestReport;
        if(this.property_data){
            this.fields = this.property_fields.concat(this.fields);
        }
    },
    methods: {
        save (index) {
            if(window.navigator.onLine){
                this.saveAPI(index)
            }
            else{
                this.saveDBI(index)
            }
        },
        saveAPI (index) {
            let item = this.my_backflow_assemblies[index]
            if(!item.backflow_test_report_id){
                this.$http.post('/backflow_test_report',{backflow_assembly_id: item.id, backflow_installed_to_code: true, 'report_date': this.today})
                    .then((results) => {
                        this.my_backflow_assemblies[index].backflow_test_report_id = results.data.data.id;
                        this.saveTest(index);
                    });
            }
            else{
                this.saveTest(index);
            }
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
                this.$http.post('/backflow_test',test)
                    .then((results) => {
                        this.my_backflow_assemblies[index].test_id = results.data.data.id;
                    });
            }
            else{
                this.$http.patch('/backflow_test/' + item.test_id, test);
            }
        },
        async saveDBI (index) {
            let item = this.my_backflow_assemblies[index];
            console.log(this.my_backflow_assemblies);
            if(!item.backflow_test_report_id && !item.backflow_test_report_id_local){
                console.log('no id')
                item.backflow_test_report_id_local = await this.$store.dispatch('saveCall',{method: 'post', url: '/backflow_test_report', payload: {backflow_assembly_id: item.id, backflow_installed_to_code: true, 'report_date': this.today}})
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
                    console.log('no id local')
                    console.log(test)
                    console.log(item)
                    item.id_local = await this.$store.dispatch('saveCall',{method: 'post', url: '/backflow_test', payload: test})
                }
                else {
                    console.log('update')
                    console.log(test)
                    console.log(item)
                    await this.$store.dispatch('updateCall',{id: item.id_local, method: 'post', url: '/backflow_test', payload: test})
                }
            }
            else{
                console.log('patch')
                console.log(test)
                console.log(item)
                await this.$store.dispatch('saveCall',{method: 'patch', url: '/backflow_test/' + item.test_id, payload: test})
            }
        },
        async saveFromDBI (){
            if(this.saving){
                return
            }
            this.saving = true;
            const calls = await this.$store.dispatch('getCalls');
            let backflow_test_report_id = null
            let response
            for(let x = 0; x < calls.length; x++){
                let call = calls[x]
                switch (call.method){
                    case 'patch' :
                        try {
                            this.$http.patch(call.url, call.payload)
                            await this.$store.dispatch('deleteCall', call.id)
                        }
                        catch{}
                        break;
                    case 'post' :
                        switch (call.url){
                            case '/backflow_test_report':
                                try {
                                    response = await this.$http.post(call.url, call.payload)
                                    await this.$store.dispatch('deleteCall', call.id)
                                    backflow_test_report_id = response.data.data.id
                                }
                                catch{}
                                console.log(response)
                                break
                            case '/backflow_test':
                                call.payload.backflow_test_report_id = call.payload.backflow_test_report_id ?? backflow_test_report_id
                                if(call.payload.backflow_test_report_id){
                                    try {
                                        response = await this.$http.post(call.url, call.payload)                 
                                        await this.$store.dispatch('deleteCall', call.id)
                                    }
                                    catch{}
                                    console.log(response)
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
        newTest (index){
            this.my_backflow_assemblies[index].test_id = null;
            this.my_backflow_assemblies[index].id_local = null;
            this.my_backflow_assemblies[index].reading_1 = null;
            this.my_backflow_assemblies[index].reading_2 = null;
            this.my_backflow_assemblies[index].reading_notes = null;
            console.log(this.my_backflow_assemblies);
        },
        editNotes (item){
            let notes = prompt('Edit Notes',item.notes);
            if(notes!=null){
                this.$http.patch('/backflow_assembly/' + item.id, {notes});
            }
        }
    },
    computed:{
        today() {
            return moment().format('YYYY-MM-DD');
        },
        ...mapState({
          contact_id: state => state.user.id
        })
    },
    watch: {
        backflow_assemblies(){
            this.my_backflow_assemblies=this.backflow_assemblies;
        }
    }
};
</script>

