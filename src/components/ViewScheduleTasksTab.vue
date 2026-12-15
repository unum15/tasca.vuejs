<template>
    <div>
        <b-container fluid>
            <b-row>
                <!-- Columns to show (#120), saved per tab in this browser. -->
                <b-col cols="auto">
                    <b-form-group label="Columns">
                        <div class="schedule-columns" ref="columnPicker">
                            <b-button variant="outline-secondary" @click="columns_open = !columns_open">
                                {{ hidden_columns.length ? `${shown_fields.length} of ${fields.length}` : 'All' }} &#9662;
                            </b-button>
                            <div v-if="columns_open" class="schedule-columns-menu">
                                <!-- v-model, which both BootstrapVue's and bootstrap-vue-next's checkbox take -->
                                <b-form-checkbox
                                    v-for="field in fields"
                                    :key="field.key"
                                    v-model="shown_columns[field.key]"
                                >{{ field.label }}</b-form-checkbox>
                            </div>
                        </div>
                    </b-form-group>
                </b-col>
                <b-col cols="auto">
                    <b-form-group label="Crew">
                        <b-form-select
                            class="schedule-select-fit"
                            @change="filtersUpdated"
                            :options="crews"
                            value-field="id"
                            text-field="name"
                            v-model="filters.crew_id"
                        >
                        </b-form-select>
                    </b-form-group>
                </b-col>
                <b-col>
                    <b-form-group label="Filter" class="mb-0">
                        <b-input-group>
                            <b-form-input
                                v-model="filter"
                                placeholder="Type to Search"
                            />
                            <b-input-group-append>
                                <b-btn :disabled="!filter" @click="filter = ''"
                                    >Clear</b-btn
                                >
                            </b-input-group-append>
                        </b-input-group>
                    </b-form-group>
                </b-col>
                <b-col
                    cols="auto"
                    v-if="
                        ['Current', 'Pending', 'All', 'On Hold'].includes(tab)
                    "
                >
                    <b-form-group label="Date" class="mb-0">
                        <b-input-group>
                            <img
                                src="@/assets/previous.png"
                                v-b-tooltip.hover
                                title="Previous Date"
                                @click="previousDate"
                                fluid
                                alt="PD"
                                style="width:25px;height:25px;"
                            />
                            <b-form-input
                                type="date"
                                class="schedule-input-fit"
                                v-model="date"
                                @input="getTasks()"
                            />
                            <img
                                src="@/assets/next.png"
                                v-b-tooltip.hover
                                title="Next Date"
                                @click="nextDate"
                                fluid
                                alt="ND"
                                style="width:25px;height:25px;"
                            />
                        </b-input-group>
                    </b-form-group>
                </b-col>
                <b-col cols="auto" v-if="['Current', 'Pending'].includes(tab)">
                    <b-form-group label="View Days" class="mb-0">
                        <b-input-group>
                            <b-form-input
                                type="number"
                                class="schedule-input-days"
                                v-model="view_days"
                                @input="getTasks()"
                            />
                        </b-input-group>
                    </b-form-group>
                </b-col>
                <b-col>
                    <br />
                    <b-button @click="getTasks()" style="margin-right:5px;"
                        >Refresh</b-button
                    >
                    <b-button @click="filtersClear()">Clear Filters</b-button>
                </b-col>
                <b-col>
                    <br />
                    <b-button @click="googleRoute()" style="margin-right:5px;"
                        >Google Map</b-button
                    >

                    <b-button @click="routeXL()">RouteXL</b-button>
                    <b-form-checkbox v-model="check_all" @change="checkAll()"
                        >Check All</b-form-checkbox
                    >
                </b-col>
            </b-row>
        </b-container>
        <b-table
            small
            striped
            hover
            foot-clone
            responsive
            :items="filtered_tasks"
            :fields="shown_fields"
            :filter="filter"
            :tbody-tr-class="rowClass"
            primary-key="row"
            class="text-left"
            :sort-compare="sortCompare"
            v-model:sort-by="sortBy"
        >
            <template v-slot:thead-top>
                <tr>
                    <th v-for="field in shown_fields" :key="field.key">
                        <b-form-input
                            type="text"
                            @input="filtersUpdated"
                            v-model="filters[field.key]"
                            v-if="filters[field.key] !== undefined"
                            :class="'schedule-filter-' + field.key"
                        ></b-form-input>
                    </th>
                </tr>
            </template>
            <template #table-colgroup="scope">
                <col
                v-for="field in scope.fields"
                :key="field.key"
                :style="{ width: getWidth(field.key) }"
                />
            </template>
            <template v-slot:cell(export)="data">
                <b-form-checkbox v-model="data.item.export" />
            </template>
            <template v-slot:cell(service_window)="data">
                <b-form-input
                    v-if="['On Hold', 'All'].filter(t => t == tab).length"
                    type="number"
                    @change="save(data.item)"
                    v-model="data.item.service_window"
                >
                </b-form-input>
                <span v-else>{{ data.value }}</span>
            </template>
            <template v-slot:cell(hold_date)="data">
                <b-form-input
                    type="date"
                    @change="save(data.item)"
                    v-model="data.item.hold_date"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(start_date)="data">
                <span
                    v-if="data.value != data.item.start_date"
                    v-b-popover.hover="{html: true, content: 'order date start date<br />\n' + data.item.order_date + ' ' + data.item.start_date}"
                    :id="'start_date_' + data.item.id"
                    style="color:purple"
                >
                    {{ data.value }}
                </span>
                <span
                    v-else
                    v-b-popover.hover="{html: true, content: 'order date<br/>\n' + data.item.order_date}"
                    :id="'start_date_' + data.item.id"
                >
                    {{ data.value }}
                </span>
            </template>
            <template v-slot:cell(order_name)="data">
                <span
                    v-b-popover.hover="data.item.order_description"
                    :id="'order_name_' + data.item.id"
                >
                    <a
                        href="/scheduler"
                        @click.stop.prevent="
                            info(data.item, data.index, $event.target)
                        "
                    >
                        {{ data.value }}
                    </a>
                </span>
            </template>
            <template v-slot:cell(client)="data">
                <a
                    :href="
                        '/client/' +
                            data.item.client_id +
                            '/project/' +
                            data.item.project_id +
                            '/order/' +
                            data.item.order_id
                    "
                    target="_blank"
                >
                    {{ data.item.client }}
                </a>
            </template>
            <template v-slot:cell(property)="data">
                <span
                    v-b-popover.hover="data.item.address"
                    :id="'property_' + data.item.id"
                    >{{ data.value }}</span
                >
                <img v-if="data.item.property_client_name != data.item.client" src="@/assets/linked.png" alt="linked" style="width:24px" v-b-popover.hover="data.item.property_client_name"/>
            </template>
            <template v-slot:cell(name)="data">
                <a
                    :href="
                        '/client/' +
                            data.item.client_id +
                            '/project/' +
                            data.item.project_id +
                            '/order/' +
                            data.item.order_id +
                            '/task/' +
                            data.item.id
                    "
                    target="_blank"
                >
                    <span
                        v-b-popover.hover="data.item.description"
                        :id="'name_' + data.item.id"
                        >{{ data.item.name }}</span
                    >
                </a>
            </template>
            <template v-slot:cell(appointment_status)="data">
                <b-form-select
                    class="schedule-select-status"

                    :options="appointment_statuses"
                    @input="save(data.item)"
                    value-field="id"
                    text-field="name"
                    v-model="data.item.appointment_status_id"
                >
                </b-form-select>
            </template>
            <template v-slot:cell(labor_assignment)="data">
                <Treeselect
                    style="width: 10rem"
                    :options="labor_assignments"
                    :normalizer="treeNormalizer"
                    v-model="data.item.labor_assignment_id"
                    @update:model-value="save(data.item)"
                />
            </template>
            <template v-slot:cell(task_status)="data">
                <b-form-select
                    :options="my_statuses(data.item)"
                    class="schedule-select-status"
                    @input="save(data.item)"
                    value-field="id"
                    text-field="name" 
                    v-model="data.item.task_status_id"
                >
                </b-form-select>
            </template>
            <template v-slot:cell(task_action)="data">
                <b-form-select
                    :options="task_actions"
                    @input="save(data.item)"
                    value-field="id"
                    text-field="name"
                    v-model="data.item.task_action_id"
                >
                </b-form-select>
            </template>
            <template v-slot:cell(crew)="data">
                <b-form-select
                    :options="crews"
                    @input="save(data.item)"
                    value-field="id"
                    text-field="name"
                    v-model="data.item.crew_id"
                >
                </b-form-select>
            </template>
            <template v-slot:cell(day)="data">
                <b-form-input
                    style="width: 5rem"
                    type="text"
                    @change="save(data.item)"
                    v-model="data.item.day"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(date)="data">
                <b-form-input
                    v-b-popover.hover="data.item.notes"
                    type="date"
                    class="schedule-input-fit"
                    @change="copyDateTmp(data.item); save(data.item)"
                    v-model="data.item.date_tmp"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(sort_order)="data">
                <b-form-input
                    class="schedule-input-4ch"
                    @change="copyOrderTmp(data.item); save(data.item)"
                    v-model="data.item.sort_order_tmp"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(crew_hours)="data">
                <b-form-input
                    class="schedule-input-6ch"
                    @change="save(data.item)"
                    v-model="data.item.crew_hours"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(time)="data">
                <b-form-input
                    type="time"
                    class="schedule-input-fit"
                    @change="save(data.item)"
                    v-model="data.item.time"
                >
                </b-form-input>
            </template>
            <template v-slot:cell(actions)="row">
                <img
                    src="@/assets/details.png"
                    v-b-tooltip.hover
                    title="Show Details"
                    @click.stop="row.toggleDetails"
                    :pressed="row.detailsShowing"
                    fluid
                    alt="DTS"
                    style="width:20px;"
                />
                <img
                    src="@/assets/add.png"
                    v-b-tooltip.hover
                    title="Add Task To Order"
                    @click.stop="addTask(row.item)"
                    fluid
                    alt="+"
                    style="width:20px;"
                />
                <br />
                <img
                    src="../assets/sms.png"
                    v-b-tooltip.hover
                    title="Send Text Message"
                    @click.stop="showSMSModal(row.item)"
                    fluid
                    alt="CS"
                    style="width:20px;"
                />
                <img
                    src="../assets/clear.png"
                    v-b-tooltip.hover
                    title="Clear Scheduling Data"
                    @click.stop="clearScheduleData(row.item)"
                    fluid
                    alt="CS"
                    style="width:20px;"
                />
        </template>
            <template v-slot:row-details="row">
                <b-card>
                    <ul>
                        <li v-for="(value, key) in row.item" :key="key">
                            {{ key }}: {{ value }}
                        </li>
                    </ul>
                </b-card>
            </template>
        </b-table>
        <b-modal
            size="xl"
            scrollable
            ref="modalInfo"
            id="modalInfo"
            @hide="resetModal"
            :title="modalInfo.title"
            ok-only
        >
            <ViewAppointment
                v-if="modalInfo.order_id"
                :appointment_id="modalInfo.appointment_id"
                :task_id="modalInfo.task_id"
                :order_id="modalInfo.order_id"
                :labor_activities="labor_activities"
            >
            </ViewAppointment>
        </b-modal>
        <text-form ref="textForm" :sms_task="sms_task"></text-form>
    </div>
</template>
<script>
import moment from 'moment'
import ViewAppointment from './ViewAppointment'
import TextForm from './TextForm'
import sortingMixin from '../mixins/Sorting.js'
import filtersMixin from '../mixins/Filters.js'
import Treeselect from '@zanmato/vue3-treeselect'
import treeFilter from '../common/TreeFilter.js'
import treeNormalizer from '../common/TreeNormalizer.js'
export default {
    name: 'ViewScheduleTab',
    components: {
        TextForm,
        ViewAppointment,
        Treeselect,
    },
    mixins: [filtersMixin, sortingMixin],
    props: {
        tab: { required: true },
        task_actions: { required: true },
        labor_assignments: { required: true },
        task_statuses: { required: true },
        labor_types: { required: true },
        appointment_statuses: { required: true },
        labor_activities: { default: () => [] },
    },
    data() {
        return {
            tasks: [],
            filtered_tasks: [],
            filter: null,
            modalInfo: {
                title: '',
                appointment_id: null,
                task_id: null,
                order_id: null,
            },
            date: moment().format('YYYY-MM-DD'),
            crews: [],
            sortBy: 'date',
            view_days: 14,
            fields: [
                {
                    key: 'export',
                    label: 'Map',
                    sortable: true,
                    filter: null,
                },
                {
                    key: 'start_date',
                    tdClass: 'text-nowrap',
                    label: 'Start Date',
                    sortable: true,
                    formatter: 'startDateFormatter',
                    sortByFormatted: true,
                },
                {
                    key: 'service_window',
                    label: 'SW',
                    sortable: true,
                },
                {
                    key: 'client',
                    tdClass: 'schedule-col-text', // see the style below
                    label: 'Client',
                    sortable: true,
                },
                {
                    key: 'property',
                    tdClass: 'schedule-col-text', // see the style below
                    label: 'Property',
                    sortable: true,
                },
                {
                    key: 'city',
                    label: 'City',
                    sortable: true,
                },
                {
                    key: 'zip',
                    tdClass: 'text-nowrap',
                    label: 'Zip',
                    sortable: true,
                },
                {
                    key: 'order_name',
                    tdClass: 'schedule-col-text', // see the style below
                    label: 'Work Order',
                    sortable: true,
                    filter: null,
                },
                {
                    key: 'name',
                    label: 'Task',
                    sortable: true,
                },
                // {
                //     key: 'order_priority',
                //     label: 'Pri',
                //     sortable: true,
                // },
                // {
                //     key: 'labor_assignment',
                //     label: 'Assignment',
                //     sortable: true,
                // },
                {
                    key: 'task_status',
                    label: 'Task Status',
                    sortable: true,
                },
                {
                    key: 'appointment_status',
                    label: 'Appointment',
                    sortable: true,
                },
                {
                    key: 'day',
                    label: 'Day',
                    sortable: true,
                },
                {
                    key: 'date',
                    label: 'Date',
                    sortable: true,
                },
                {
                    key: 'sort_order',
                    label: 'Order',
                    sortable: true,
                },
                {
                    key: 'crew_hours',
                    label: 'Crew Hours',
                    sortable: true,
                },
                {
                    key: 'time',
                    label: 'Time',
                    sortable: true,
                },
                {
                    key: 'actions',
                    label: 'Actions',
                },
            ],
            sms_task: {},
            creating_appointment_task: null,
            check_all: false,
            shown_columns: {},
            columns_open: false,
        }
    },
    computed: {
        hidden_columns() {
            return this.fields.map(f => f.key).filter(k => this.shown_columns[k] === false)
        },
        shown_fields() {
            return this.fields.filter(f => this.shown_columns[f.key] !== false)
        },
        columns_storage_key() {
            return 'scheduler-hidden-columns-' + this.tab
        },
    },
    watch: {
        hidden_columns(hidden, before) {
            localStorage.setItem(this.columns_storage_key, JSON.stringify(hidden))
            // A filter on a column just hidden would hide rows with no visible reason.
            const cleared = hidden.filter(k => !before.includes(k) && this.filters[k])
            cleared.forEach(k => (this.filters[k] = ''))
            if (cleared.length) {
                this.filtersUpdated()
            }
        },
    },
    mounted() {
        document.addEventListener('click', this.closeColumnPicker)
    },
    beforeUnmount() {
        document.removeEventListener('click', this.closeColumnPicker)
    },
    created() {
        switch (this.tab) {
            case 'All':
            case 'On Hold':
                this.fields = [
                    {
                        key: 'export',
                        label: 'Copy',
                        sortable: true,
                        filter: null,
                    },
                    {
                        key: 'start_date',
                        tdClass: 'text-nowrap',
                        label: 'Start Date',
                        sortable: true,
                    },
                    {
                        key: 'service_window',
                        label: 'SW',
                        sortable: true,
                    },
                    {
                        key: 'hold_date',
                        tdClass: 'text-nowrap',
                        label: 'Hold Date',
                        sortable: true,
                    },
                    {
                        key: 'order_name',
                        tdClass: 'schedule-col-text', // see the style below
                        label: 'Work Order Name',
                        sortable: true,
                        filter: null,
                    },
                    {
                        key: 'client',
                        tdClass: 'schedule-col-text', // see the style below
                        label: 'Client',
                        sortable: true,
                    },
                    {
                        key: 'property',
                        tdClass: 'schedule-col-text', // see the style below
                        label: 'Property',
                        sortable: true,
                    },
                    {
                        key: 'name',
                        label: 'Name',
                        sortable: true,
                    },
                    {
                        key: 'labor_assignment',
                        label: 'Assignment',
                        sortable: true,
                    },
                    {
                        key: 'task_status',
                        label: 'Status',
                        sortable: true,
                    },
                    {
                        key: 'date',
                        label: 'Date',
                        sortable: true,
                    },
                    {
                        key: 'crew',
                        label: 'Crew',
                        sortable: true,
                    },
                    {
                        key: 'crew_hours',
                        label: 'Crew Hours',
                        sortable: true,
                    },
                    {
                        key: 'actions',
                        label: 'Actions',
                    },
                ]
        }
        let filters = this.fields.map(f => f.key)
        filters.pop()
        filters.push('crew_id')
        this.filtersInit('schedule ' + this.tab, filters)
        let hidden = []
        try {
            hidden = JSON.parse(localStorage.getItem(this.columns_storage_key) || '[]')
        } catch (e) {
            // Unreadable: show them all.
        }
        this.shown_columns = Object.fromEntries(
            this.fields.map(f => [f.key, !(Array.isArray(hidden) && hidden.includes(f.key))])
        )
        this.filters.crew_id = '.*'
        this.$http.get('/crews').then(response => {
            this.crews = response.data
            this.crews.unshift({ id: '.*', name: 'All' })
            this.crews.unshift({ id: '^$', name: 'None' })
        })
        this.getTasks()
    },
    methods: {
        treeFilter,
        treeNormalizer,
        closeColumnPicker(event) {
            if (this.columns_open && this.$refs.columnPicker && !this.$refs.columnPicker.contains(event.target)) {
                this.columns_open = false
            }
        },
        getTasks() {
            this.$http
                .get(
                    '/schedule?status=' +
                        escape(this.tab) +
                        '&date=' +
                        this.date +
                        '&view_days=' +
                        this.view_days
                )
                .then(results => {
                    if (['Pending', 'On Hold', 'All'].includes(this.tab)) {
                        this.sortBy = 'start_date'
                    }
                    const tasks = results.data
                    for (let t of tasks) {
                        t.sort_order_tmp = t.sort_order
                        t.date_tmp = t.date
                        t.export = false
                    }
                    this.tasks = tasks
                    this.filtersUpdated()
                })
        },
        previousDate() {
            this.date = moment(this.date)
                .subtract(1, 'day')
                .format('YYYY-MM-DD')
            this.getTasks()
        },
        nextDate() {
            this.date = moment(this.date)
                .add(1, 'day')
                .format('YYYY-MM-DD')
            this.getTasks()
        },
        info(item) {
            this.modalInfo.title = `${item.order_name} -- ${item.name}`
            this.modalInfo.appointment_id = item.id
            this.modalInfo.task_id = item.task_id
            this.modalInfo.order_id = item.order_id
            this.$refs['modalInfo'].show()
        },
        resetModal() {
            this.modalInfo.title = ''
            this.modalInfo.content = ''
            this.modalInfo.id = null
        },
        addTask(task) {
            var new_task = {
                order_id: task.id,
                billable: true,
            }
            this.$http.post('/task', new_task).then(response => {
                this.tasks.push(response.data)
            })
        },
        clearScheduleData(task) {
            task.day = null
            task.date = null
            task.time = null
            task.sort_order = null
            this.save(task)
        },
        copyOrderTmp(item) {
            item.sort_order = item.sort_order_tmp
        },
        copyDateTmp(item) {
            item.date = item.date_tmp
        },
        my_statuses(item) {
            const statuses = []
            this.task_statuses.forEach(status => {
                for (var i = 0; i < status.labor_types.length; i++) {
                    if (status.labor_types[i].id == item.labor_type_id) {
                        status.sort_order = status.labor_types[i].pivot.sort_order
                        statuses.push(status)
                    }
                }
            })
            return statuses.sort((a, b) => {
                if(a.sort_order == null || a.sort_order == ""){
                return 1
                }
                if(b.sort_order == null || b.sort_order == ""){
                return -1
                }
                return a.sort_order > b.sort_order ? 1 : -1
            })
        },
        async save(item) {
            if (this.creating_appointment_task) {
                const response = await this.creating_appointment_task
                if (response.data.data.task_id == item.task_id) {
                    item.id = response.data.data.id
                }
            }
            const current_status = this.appointment_statuses.find((as) => as.id == item.appointment_status_id)
            if(current_status){
                item.appointment_status = current_status.name
            }
            var appointment = {
                appointment_status_id: item.appointment_status_id,
                task_id: item.task_id,
                day: item.day,
                date: item.date,
                time: item.time,
                sort_order: item.sort_order,
            }
            if (item.id) {
                this.$http.patch('/appointment/' + item.id, appointment)
            } else {
                this.creating_appointment_task = this.$http.post(
                    '/appointment',
                    appointment
                )
                this.creating_appointment_task
                    .then(response => {
                        item.id = response.data.data.id
                    })
                    .catch(() => {
                        alert('Failed saving appointment')
                    })
            }
            var task = {
                labor_assignment_id: item.labor_assignment_id,
                task_status_id: item.task_status_id,
                task_action_id: item.task_action_id,
                crew_hours: item.crew_hours,
                crew_id: item.crew_id,
                hold_date: item.hold_date,
            }
            this.$http.patch('/task/' + item.task_id, task)
            var order = {
                service_window: item.service_window,
            }
            this.$http.patch('/order/' + item.order_id, order)
        },
        rowClass(item) {
            var today = moment()
            var window_date = moment(item.start_date).add(
                item.service_window,
                'days'
            )
            var classes = []
            if (window_date < today) {
                classes.push('font-weight-bold')
            }
            if (item.labor_type_id == 1) {
                switch (item.order_status_type_id) {
                    case 1:
                        classes.push('table-danger')
                        break
                    case 2:
                        classes.push('table-warning')
                        break
                    case 3:
                        classes.push('table-success')
                        break
                }
            }
            return classes
        },
        filtersUpdated() {
            this.filtered_tasks = this.filterColumns(this.tasks)
        },
        startDateFormatter(value, key, item) {
            return item.hold_date ?? value
        },
        async showSMSModal(task) {
            this.sms_task = task
            await this.$nextTick()
            this.$refs.textForm.showSMSModal()
        },
        googleRoute() {
            window.open(
                'https://www.google.com/maps/dir/' +
                    this.filtered_tasks
                        .filter(t => t.export)
                        .sort((a, b) => {
                            const dates = a['date']
                                ? a['date'].localeCompare(
                                      b['date'],
                                      undefined,
                                      {
                                          numeric: true,
                                          sensitivity: 'base',
                                      }
                                  )
                                : b['date']
                                ? 1
                                : 0
                            const sort = a['sort_order']
                                ? a['sort_order'].localeCompare(
                                      b['sort_order'],
                                      undefined,
                                      { numeric: true, sensitivity: 'base' }
                                  )
                                : b['sort_order']
                                ? 1
                                : 0

                            const time = a['time']
                                ? a['time'].localeCompare(b[time], undefined, {
                                      numeric: true,
                                      sensitivity: 'base',
                                  })
                                : b['time']
                                ? 1
                                : 0
                            return dates !== 0
                                ? dates
                                : sort !== 0
                                ? sort
                                : time
                        })
                        .map(t => t.address)
                        .join('/'),
                '_blank',
                'popup=yes'
            )
        },
        routeXL() {
            const selected_tasks = this.filtered_tasks
                .filter(t => t.export)
                .map(t => {
                    const minutes = t.crew_hours > 0.5 ? t.crew_hours * 60 : 30
                    return `${t.address} @${t.client} - ${t.property}@ (${minutes})`
                })
                .join('\n')
            navigator.clipboard.writeText(selected_tasks)
        },
        checkAll() {
            for (const task of this.filtered_tasks) {
                task.export = this.check_all
            }
        },
        getWidth(key){
            switch (key) {
                case 'export':
                    return '3em'
                case 'start_date':
                    return '6em'
                case 'service_window':
                    return 'calc(5ch + 0.6rem)' // 5 characters plus the cell padding
                case 'name':
                    return '100%' // the task column takes the space left over
                // These columns shrink to their input (sized in the style below).
                case 'task_status':
                case 'appointment_status':
                case 'day':
                case 'date':
                case 'sort_order':
                case 'crew_hours':
                case 'time':
                    return '1%'
                default:
                    return ''
            }
        }
    },
}
</script>
<style>
/* Scheduler inputs sized to their content, not stretched with the table (#120):
   date and time at the browser's natural width for them; Order fits 4 digits,
   Crew Hours fits 123.45. */
/* The Task column takes the space left over (#120); on wide screens the other text
   columns keep a sensible minimum instead of shrinking to their longest word. */
@media (min-width: 1600px) {
    td.schedule-col-text {
        /* 8rem up to ~1920px wide, then growing with the screen */
        min-width: max(8rem, calc(10vw - 4rem));
    }
}
/* Header fields sized to their content (#120). */
.custom-select.schedule-select-fit {
    width: auto;
}
.input-group > .form-control.schedule-input-days {
    flex: 0 0 auto;
    width: calc(5ch + 2.5rem);
}
.schedule-columns {
    position: relative;
}
.schedule-columns-menu {
    position: absolute;
    z-index: 1000;
    top: 100%;
    left: 0;
    min-width: 12rem;
    padding: 0.5rem 1rem;
    text-align: left;
    white-space: nowrap;
    background: white;
    border: 1px solid rgba(0, 0, 0, 0.15);
    border-radius: 0.25rem;
    box-shadow: 0 0.25rem 0.5rem rgba(0, 0, 0, 0.15);
}
.custom-select.schedule-select-status {
    width: calc(7rem + 5ch);
}
.form-control.schedule-input-fit {
    width: auto;
}
.form-control.schedule-input-4ch {
    width: calc(4ch + 1.5rem + 4px);
}
.form-control.schedule-input-6ch {
    width: calc(6ch + 1.5rem + 4px);
}
/* City and Zip shrink to their widest visible value, so filtering them down to a few
   short rows used to squeeze their filter box to 3 letters (#120). */
.form-control.schedule-filter-city {
    min-width: 8rem;
}
.form-control.schedule-filter-zip {
    min-width: calc(5ch + 1.5rem + 4px); /* 5 digits plus the padding and border */
}
.select-message {
    padding: 10px;
    border: 1px solid black;
}
.select-message:hover {
    background-color: #999999;
    cursor: pointer;
}
</style>
