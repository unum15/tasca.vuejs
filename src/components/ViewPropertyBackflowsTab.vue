<template>
    <div>
        <b-tabs @activate-tab="tabChanged">
            <b-tab title="Backflow Assemblies">
                <b-table
                    small
                    striped
                    hover
                    :items="filtered_backflow_assemblies"
                    :fields="fields"
                    selectable
                    style="text-align:left;"
                    @row-clicked="rowClicked"
                >
                    <template v-slot:thead-top>
                        <tr>
                            <th v-for="field in fields" :key="field.key">
                                <b-form-input type="text" size="sm" v-model="filters[field.key]" v-if="filters[field.key] !== undefined"></b-form-input>
                            </th>
                        </tr>
                    </template>
                    <template v-slot:cell(placement)="data">
                        <span
                            v-b-popover.hover.top="
                                (data.item.backflow_water_system
                                    ? data.item.backflow_water_system.name
                                    : '') +
                                    (data.item.contact
                                        ? '-' + data.item.contact.name
                                        : '')
                            "
                        >
                            {{ data.value }}
                        </span>
                    </template>
                    <template v-slot:cell(backflow_manufacturer_id)="data">
                        <span
                            v-b-popover.hover.top="
                                data.item.created_at +
                                    '-' +
                                    data.item.updated_at
                            "
                        >
                            {{ data.value }}
                        </span>
                    </template>
                    <template v-slot:cell(serial_number)="data">
                        <a
                            href=""
                            @click.stop.prevent="editBackflow(data.item.id)"
                        >
                            {{ data.value ? data.value : 'None' }}
                        </a>
                    </template>
                    <template v-slot:cell(active)="data">
                        <b-form-checkbox
                            v-model="data.value"
                            @change="saveBackflow(data.item)"
                        />
                    </template>
                    <template v-slot:cell(include)="data">
                        <b-form-checkbox
                            @change="include(data.item)"
                            v-if="data.item.backflow_test_reports.length"
                        />
                    </template>
                    <template v-slot:row-details="data">
                        <ViewBackflowsReportsTab
                            v-if="
                                data.item.backflow_test_reports.length &&
                                    !data.item.show_all_reports
                            "
                            :backflow_test_reports="[
                                data.item.backflow_test_reports[0],
                            ]"
                        >
                        </ViewBackflowsReportsTab>
                        <ViewBackflowsReportsTab
                            v-if="
                                data.item.backflow_test_reports.length &&
                                    data.item.show_all_reports
                            "
                            :backflow_test_reports="
                                data.item.backflow_test_reports
                            "
                        >
                        </ViewBackflowsReportsTab>
                        <img
                            src="@/assets/expand.png"
                            v-if="
                                data.item.backflow_test_reports.length &&
                                    !data.item.show_all_reports
                            "
                            v-b-tooltip.hover
                            title="Show All Reports"
                            @click.stop="showReports(data.item.id)"
                            fluid
                            alt="+"
                            style="width:20px;"
                        />
                        <img
                            src="@/assets/collapse.png"
                            v-if="
                                data.item.backflow_test_reports.length &&
                                    data.item.show_all_reports
                            "
                            v-b-tooltip.hover
                            title="Show All Reports"
                            @click.stop="hideReports(data.item.id)"
                            fluid
                            alt="x"
                            style="width:20px;"
                        />
                    </template>
                </b-table>
                <img
                    src="@/assets/add.png"
                    v-b-tooltip.hover
                    title="Add Backflow"
                    @click.stop="addBackflow()"
                    fluid
                    alt="x"
                    style="width:20px;"
                />
            </b-tab>
            <b-tab title="Accounts">
                <b-tabs
                    vertical
                    pills
                    v-model="current_tab"
                    :key="accounts.length"
                >
                    <b-tab
                        v-for="(account, index) in accounts"
                        :key="account.id"
                        :active="accountIsActive(index)"
                    >
                        <template v-slot:title>
                            <div style="text-align:left">
                                {{ account.number }}
                            </div>
                        </template>
                        <b-container>
                            <b-row>
                                <b-col>
                                    Water System
                                </b-col>                            
                                <b-col style="text-align: left;">
                                    <el-select v-model="account.backflow_water_system_id" filterable default-first-option
                                        placeholder="Select Water System" @change="save" clearable>
                                        <el-option v-for="system in systems" :key="system.id" :label="system.name"
                                            :value="system.id">
                                        </el-option>
                                    </el-select>
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    Number
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.number"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    Name
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.name"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    Address
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.address"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    City
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.city"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    Access Code
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.access_code"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                            <b-row>
                                <b-col>
                                    Notes
                                </b-col>
                                <b-col>
                                    <b-input
                                        type="text"
                                        v-model="account.notes"
                                        @change="saveAccount(account)"
                                    />
                                </b-col>
                            </b-row>
                        </b-container>
                    </b-tab>
                    <img
                        src="@/assets/add.png"
                        v-b-tooltip.hover
                        title="Add Account"
                        @click.stop="addAccount()"
                        fluid
                        alt="x"
                        style="width:20px;"
                    />
                </b-tabs>
            </b-tab>
        </b-tabs>
        <b-modal
            ref="backflow-add-modal"
            title="Add Backflow"
            @ok="backflowAdded"
        >
            <EditBackflowAssemblyForm
                :default_client_id="client_id"
                :default_property_id="property_id"
                :default_contact_id="contact_id"
            ></EditBackflowAssemblyForm>
        </b-modal>
    </div>
</template>
<script>
import ViewBackflowsReportsTab from './ViewBackflowsReportsTab'
import EditBackflowAssemblyForm from './EditBackflowAssemblyForm'
import filtersMixin from '../mixins/Filters.js'

// A function, not a method name: the table is inside a b-tab, and BootstrapVue
// looks up string formatters on the table's parent.
function formatRemovedReplaced(value, key, item) {
    let date = item.r_or_r_date || ''
    if (!value) {
        return date
    }
    let label = value.charAt(0).toUpperCase() + value.slice(1)
    return date ? label + ' ' + date : label
}

export default {
    name: 'ViewPropertyBackflowsTab',
    mixins: [filtersMixin],
    components: {
        ViewBackflowsReportsTab,
        EditBackflowAssemblyForm,
    },
    props: {
        client_id: { required: true },
        property_id: { required: true },
        contact_id: { required: false, default: null },
    },
    data() {
        return {
            backflow_assemblies: [],
            accounts: [],
            systems: [],
            current_tab: 0,
            change_tab: false,
            account_change_tab: false,
            fields: [
                {
                    key: 'use',
                    label: 'Use',
                    sortable: true,
                },
                {
                    key: 'property_unit.name',
                    label: 'Unit',
                    sortable: true,
                },
                {
                    key: 'placement',
                    label: 'Placement',
                    sortable: true,
                },
                {
                    key: 'backflow_type.name',
                    label: 'Type',
                    sortable: true,
                },
                {
                    key: 'backflow_manufacturer.name',
                    label: 'Manufacturer',
                    sortable: true,
                },
                {
                    key: 'backflow_size.name',
                    label: 'Size',
                    sortable: true,
                },
                {
                    key: 'backflow_model.name',
                    label: 'Model',
                    sortable: true,
                },
                {
                    key: 'serial_number',
                    label: 'Serial',
                    sortable: true,
                },
                {
                    key: 'active',
                    label: 'Active',
                    sortable: true,
                },
                {
                    key: 'r_or_r',
                    label: 'Removed/Replaced',
                    sortable: true,
                    sortByFormatted: true,
                    formatter: formatRemovedReplaced,
                },
                {
                    key: 'month',
                    label: 'Month',
                    sortable: true,
                },
                {
                    key: 'notes',
                    label: 'Notes',
                    sortable: true,
                },
                {
                    key: 'include',
                    label: 'To Print',
                    sortable: false,
                },
            ],
            test_fields: [
                {
                    key: 'report_date',
                    label: 'Report Date',
                    sortable: true,
                },
                {
                    key: 'submitted_date',
                    label: 'Submit Date',
                    sortable: true,
                },
                {
                    key: 'test_1',
                    label: 'Test #1',
                    sortable: false,
                },
                {
                    key: 'test_2',
                    label: 'Test #2',
                    sortable: false,
                },
                {
                    key: 'repairs',
                    label: 'Repairs',
                    sortable: false,
                },
                {
                    key: 'tester',
                    label: 'Tester',
                    sortable: true,
                },
            ],
        }
    },
    computed: {
        filtered_backflow_assemblies() {
            return this.filterColumns(this.backflow_assemblies)
        },
    },
    created() {
        // Not filtersInit: these filters are per property, so they are not
        // saved, and Active starts at "yes" each time (#9).
        this.fields.forEach(f => {
            if (f.key !== 'include') {
                this.filters[f.key] = ''
            }
        })
        this.filters.active = 'yes'
        this.$http.get('/backflow_water_systems').then(response => {
            this.systems = response.data.data;
        });
        this.getBackflows()
        this.$http
            .get('/property_accounts?property_id=' + this.property_id)
            .then(response => {
                this.accounts = response.data.data
            })
    },
    methods: {
        getBackflows() {
            this.$http
                .get(
                    '/backflow_assemblies?includes=backflow_manufacturer,backflow_type,backflow_size,backflow_model,backflow_water_system,contact,backflow_tests,backflow_test_reports,backflow_test_reports.backflow_tests,backflow_test_reports.backflow_tests.contact,backflow_test_reports.backflow_repairs,backflow_test_reports.backflow_repairs.backflow_valve_part,property_unit&property_id=' +
                        this.property_id
                )
                .then(response => {
                    this.backflow_assemblies = response.data.data
                })
        },
        isActive(index) {
            if (this.change_tab && index == this.properties.length - 1) {
                return true
            }
            return false
        },
        accountIsActive(index) {
            if (this.account_change_tab && index == this.accounts.length - 1) {
                return true
            }
            return false
        },
        rowClicked(item) {
            item._showDetails = !item._showDetails
        },
        showReports(id) {
            let a = this.backflow_assemblies.filter(a => a.id == id)
            a[0].show_all_reports = true
            let b = this.backflow_assemblies
            this.backflow_assemblies = []
            this.backflow_assemblies = b
        },
        hideReports(id) {
            let a = this.backflow_assemblies.filter(a => a.id == id)
            a[0].show_all_reports = false
            let b = this.backflow_assemblies
            this.backflow_assemblies = []
            this.backflow_assemblies = b
        },
        include(backflow) {
            this.$emit('include-backflow', backflow)
        },
        saveBackflow(backflow) {
            this.$http.patch('/backflow_assembly/' + backflow.id, {
                active: !backflow.active,
            })
        },
        addAccount() {
            this.accounts.push({ id: null, property_id: this.property_id })
            this.account_change_tab = true
        },
        addBackflow() {
            this.$refs['backflow-add-modal'].show()
        },
        backflowAdded() {
            this.getBackflows()
        },
        saveAccount(account) {
            if (account.number === null) {
                return
            }
            if (account.id === null) {
                this.$http.post('/property_account', account).then(results => {
                    account.id = results.data.data.id
                })
            } else {
                this.$http.patch('/property_account/' + account.id, account)
            }
        },
        editBackflow(id) {
            window.open(`/backflow_assembly/${id}`, '_blank', 'popup=yes')
        },
        filtersSave() {},
        tabChanged(newTab){
           this.$emit('change-tab', newTab)
        }
    },    
}
</script>
