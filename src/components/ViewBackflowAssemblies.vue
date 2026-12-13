<template>
    <div>
        <TopMenu></TopMenu>
        <head>
            View Backflow Assemblies
        </head>
        <main>
            <h1>View Backflow Assemblies</h1>
            <b-container fluid>
                <b-row>
                  <b-col md="6" class="my-1">
                    <b-form-group label="Filter" class="mb-0">
                      <b-input-group>
                        <b-form-input v-model="filter" placeholder="Type to Search" />
                        <b-input-group-append>
                          <b-btn :disabled="!filter" @click="filter = ''">Clear</b-btn>
                        </b-input-group-append>
                      </b-input-group>
                    </b-form-group>
                  </b-col>
                  <b-col>
                    <b-form-group label="Show Submitted" class="mb-0">
                      <b-form-checkbox v-model="submitted">
                      </b-form-checkbox>
                    </b-form-group>
                  </b-col>
                </b-row>
            </b-container>
            <b-table
                small
                striped
                hover
                :filter="filter"
                :items="filtered_backflow_assemblies"
                :fields="fields"
                sort-by="id"
                :sort-desc="true"
                style="text-align:left;"
            >
                <template v-slot:thead-top>
                    <tr>
                        <th v-for="field in fields" :key="field.key">
                            <b-form-input type="text" @input="filtersUpdated" v-model="filters[field.key]" v-if="filters[field.key] !== undefined "></b-form-input>
                        </th>  
                    </tr>
                </template>
                <template v-slot:[client_slot]="data">
                    <a v-if="data.item.property" :href="'/client/' + data.item.property.client_id + '/backflow/' + data.item.id" target="_blank">{{ data.value }}</a>
                </template>
                <template v-slot:cell(property)="data">
                    <span v-b-popover.hover="popover(propertyDetails(data.item))">{{ data.value }}</span>
                </template>
                <template v-slot:[model_slot]="data">
                    <span v-b-popover.hover="popover(modelDetails(data.item))">{{ data.value }}</span>
                </template>
                <template v-slot:cell(serial_number)="data">
                    <a :href="'/backflow_assembly/' + data.item.id" @click.prevent="editBackflow(data.item.id)">{{ data.value || 'None' }}</a>
                </template>
                <template v-slot:cell(contact)="data">
                    <span v-b-popover.hover="data.item.contact ? (data.item.contact.phone_numbers.length > 0 ? data.item.contact.phone_numbers[0].phone_number + ' ' : '') + (data.item.contact.emails.length > 0 ? data.item.contact.emails[0].email : '') : ''" :id="'property_' + data.item.id">{{ data.value }}</span>
                </template>
                <template v-slot:cell(updated_at)="data">
                    {{ data.value.substr(0,10) }}
                </template>
                <template v-slot:cell(active)="data">
                    <b-form-checkbox v-model="data.item.active" @change="saveActive(data.item)">
                    </b-form-checkbox>
                </template>
            </b-table>
        </main>
    </div>
</template>
<script>
import TopMenu from './TopMenu';
import LogicNode from '../common/LogicNode.js';
import filtersMixin from '../mixins/Filters.js';
export default {
    name: 'ViewBackflowAssemblies',
    components: {
        'TopMenu': TopMenu,
    },
    mixins: [filtersMixin],
    data() {
        return {
            backflow_assemblies: [],
            filtered_backflow_assemblies: [],
            filter: null,
            month_match: null,
            month_logic: null,
            submitted: true,
            // Slot names with dots, which a static v-slot name can't hold
            client_slot: 'cell(property.client.name)',
            model_slot: 'cell(backflow_model.name)',
            fields: [
                    {
                        key: 'id',
                        label: 'Id',
                        sortable: true
                    },
                    {
                        key: 'property.client.name',
                        label: 'Client',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'property',
                        label: 'Property',
                        sortable: true,
                        filter: null,
                        formatter: 'formatProperty',
                        sortByFormatted: true // the value is an object; sort by the name shown
                    },
                    {
                        key: 'contact',
                        label: 'Contact',
                        sortable: true,
                        filter: null,
                        formatter: 'formatContact',
                        sortByFormatted: true // the value is an object; sort by the name shown
                    },
                    {
                        key: 'backflow_water_system.name',
                        label: 'System',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'use',
                        label: 'Use',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'placement',
                        label: 'Placement',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'backflow_type.name',
                        label: 'Type',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'backflow_manufacturer.name',
                        label: 'Manufacturer',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'backflow_size.name',
                        label: 'Size',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'backflow_model.name',
                        label: 'Model',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'serial_number',
                        label: 'Serial',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'active',
                        label: 'Active',
                        sortable: true,
                        filter: 'yes'
                    },
                    {
                        key: 'month',
                        label: 'Month',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'notes',
                        label: 'Notes',
                        sortable: true,
                        filter: null
                    },
                    {
                        key: 'backflow_test_reports',
                        label: 'Last Test',
                        sortable: true,
                        filter: null,
                        formatter: 'formatTests'
                    },
                    {
                        key: 'updated_at',
                        label: 'Updated At',
                        sortable: true,
                        filter: null
                    },
            ],
            active_filter: 1,
            active_values: [
                {
                    value: '1',
                    text: 'Active Only'
                },
                {
                    value: '0',
                    text: 'Inactive Only'
                },
                {
                    value: '',
                    text: 'All'
                }
            ]
        }
    },
    created() {
        // Its own name: 'assets' was shared with the Assets page, and each page's
        // saved filters replaced the other's. Active starts at "yes" (#21).
        this.filtersInit('backflow_assemblies', this.fields.map(f => (f.key)), { active: 'yes' });
        this.getBackflowAssemblies();
    },
    methods: {
        getBackflowAssemblies(){
            this.$http.get('/backflow_assemblies?includes=contact,property,backflow_water_system,backflow_size,backflow_type,backflow_manufacturer,backflow_model,backflow_test_reports,property_unit,property.client,contact.emails,contact.phoneNumbers').then(response => {
                this.backflow_assemblies = response.data.data;
                this.filtersUpdated();
            });
        },
        saveActive(item){
            let ba = {
                active: item.active
            }
            this.$http.patch('/backflow_assembly/' + item.id, ba);
        },
        filtersUpdated(){
            this.filtered_backflow_assemblies=this.filterColumns(this.backflow_assemblies);
        },
        formatTests(value){
            return value.length > 0 ? value[0].report_date : null;
        },
        // Names are shown without stray spaces (HTML hides them), so sort on them that
        // way too: a leading space sorted those names first, as a second group (#125).
        formatProperty(value,field,item){
            return item.property ? this.tidy(item.property.name) : ''
        },
        formatContact(value,field,item){
            return item.contact ? this.tidy(item.contact.name) : ''
        },
        tidy(name){
            return (name || '').replace(/\s+/g, ' ').trim()
        },
        // Popovers keep their line breaks (popover-lines style below); none when empty.
        popover(lines){
            const content = lines.filter(Boolean).join('\n');
            return content ? { content, customClass: 'popover-lines' } : { content: '', disabled: true };
        },
        propertyDetails(item){
            const p = item.property || {};
            const street = [p.address1, p.address2].filter(Boolean).join(' ');
            const town = [p.city, [p.state, p.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
            return [street, town, item.property_unit ? 'Unit: ' + item.property_unit.name : ''];
        },
        modelDetails(item){
            const day = d => (d ? d.substr(0, 10) : '');
            const r_or_r = item.r_or_r ? item.r_or_r.charAt(0).toUpperCase() + item.r_or_r.slice(1) : 'Removed/Replaced';
            return [
                'Created: ' + day(item.created_at),
                'Updated: ' + day(item.updated_at),
                item.r_or_r || item.r_or_r_date ? r_or_r + ': ' + day(item.r_or_r_date) : '',
            ];
        },
        editBackflow(id){
            // A pop-up, like the client page's serial links (#21), sized to the edit
            // form: 1200px fits its fixed-width container (#19).
            window.open('/backflow_assembly/' + id, '_blank', 'popup=yes,width=1200,height=620');
        }
    },
    computed: {
        month_match_state () {
            return this.month_match ? this.month_logic.valid : null;
        },
    },
    watch: {
        month_match(value){
            this.month_logic = new LogicNode(value,true);
        },
    }
}
</script>
<style>
.popover-lines .popover-body {
    white-space: pre-line;
}
</style>

