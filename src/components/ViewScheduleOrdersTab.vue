<template>
    <div>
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
                    <br />
                    <b-button @click="getOrders()">Refresh</b-button>
                </b-col>
            </b-row>
        </b-container>
        <b-table small striped hover foot-clone :items="filtered_orders" :fields="fields" :filter="filter" primary-key="id"
            style="text-align:left;">
            <template #thead-top>
                <tr>
                    <th v-for="field in fields" :key="field.key">
                        <b-form-input type="text" @input="filtersUpdated" v-model="filters[field.key]"
                            v-if="filters[field.key] !== undefined"></b-form-input>
                    </th>
                </tr>
            </template>
            <template v-slot:cell(project)="data">
                <a
                    :href="'/client/' + data.item.project.client_id + '/project/' + data.item.project_id + '/order/' + data.item.id">
                    {{ data.value }} </a>
            </template>
            <template v-slot:cell(property)="data">
                    {{ data.value }}
                    <img v-if="data.item.properties.length && data.item.properties[0].client.name != data.item.project.client.name" src="@/assets/linked.png" alt="linked" style="width:24px" v-b-popover.hover="data.item.properties[0].client.name"/>
            </template>
            <template v-slot:cell(name)="data">
                <a href="/scheduler" @click.stop.prevent="info(data.item, data.index, $event.target)"> {{ data.value }} </a>
            </template>
            <template v-slot:cell(hours)="data">
                {{ getTotalHours(data.item) }}
            </template>
            <template v-slot:cell(close_date)="data">
                <b-form-input type="date" @change="save(data.item)" v-model="data.item.close_date">
                </b-form-input>
            </template>
            <template v-slot:cell(actions)="row">
                <img src="@/assets/details.png" v-b-tooltip.hover title="Show Tasks" @click.stop="row.toggleDetails"
                    :pressed="row.detailsShowing" fluid alt="DTS" style="width:20px;" />
                <img src="@/assets/checkmark.png" v-b-tooltip.hover title="Mark All Dates" @click="showMarkDates(row.item)"
                    fluid alt="Dates" style="width:20px;" />
            </template>
            <template v-slot:row-details="row">
                <ViewScheduleOrdersTabTasks :order="row.item" :tasks="row.item.tasks">
                </ViewScheduleOrdersTabTasks>
            </template>
        </b-table>
        <b-modal size="xl" scrollable ref="modalInfo" id="modalInfo" @hide="resetModal" :title="modalInfo.title" ok-only>
            <ViewAppointment v-if="modalInfo.order_id" :order_id="modalInfo.order_id" :task_id="modalInfo.task_id"
                :labor_activities="labor_activities">
            </ViewAppointment>
        </b-modal>
        <b-modal content-class="modal-date" ref="modalDate" title="Mark All Dates" :ok-disabled="!date_mark" @ok="markDates()">
            <b-form-input type="date" v-model="date_mark" />
        </b-modal>
    </div>
</template>
<script>
import dayjs from 'dayjs';
import ViewScheduleOrdersTabTasks from './ViewScheduleOrdersTabTasks';
import ViewAppointment from './ViewAppointment';
import filtersMixin from '../mixins/Filters.js';
export default {
    name: 'ViewScheduleOrdersTab',
    components: {
        'ViewScheduleOrdersTabTasks': ViewScheduleOrdersTabTasks,
        'ViewAppointment': ViewAppointment
    },
    mixins: [filtersMixin],
    props: {
        tab: { required: true },
        labor_activities: { default: (() => ([])) }
    },
    data() {
        return {
            orders: [],
            filtered_orders: [],
            filter: null,
            modalInfo: { title: '', content: '', order_id: null, task_id: null },
            date_order: {},
            date_mark: null,
            fields: [
                {
                    key: 'date',
                    label: 'Open Date',
                    sortable: true,
                },
                {
                    key: 'approval_date',
                    label: 'Approval Date',
                    sortable: true,
                },
                {
                    key: 'start_date',
                    label: 'Start Date',
                    sortable: true,
                },
                {
                    key: 'hours',
                    label: 'Total Hours',
                    sortable: true,
                },
                {
                    key: 'project.client.name',
                    label: 'Client',
                    sortable: true,
                },
                {
                    key: 'property',
                    label: 'Property',
                    sortable: true,
                    formatter: 'propertyFormatter',
                    sortByFormatted: true,
                },
                {
                    key: 'name',
                    label: 'Name',
                    sortable: true,
                },
                {
                    key: 'description',
                    label: 'Description',
                },
                {
                    key: 'close_date',
                    label: 'Closed',
                },
                {
                    key: 'actions',
                    label: 'Actions',
                }
            ]

        }
    },
    created() {
        let filters = this.fields.map(f => (f.key));
        filters.pop();
        this.filtersInit('schedule ' + this.tab, filters);
        this.getOrders();
    },
    methods: {
        getOrders() {
            this.$http.get('/orders?status=' + this.tab + '&includes=tasks,task.appointments,task.appointments.clock_ins,properties').then((results) => {
                this.orders = results.data;
                this.filtersUpdated();
            });
        },
        save(item) {
            var order = {
                close_date: item.close_date,
            }
            this.$http.patch('/order/' + item.id, order);
        },
        markDates() {
            if (!this.date_order.tasks) {
                return;
            }
            let all = true;
            const new_date = dayjs(this.date_mark).format('YYYY-MM-DD');
            this.date_order.tasks.forEach(t => {
                if (!t.completion_date) {
                    all = false;
                    return;
                }
                const empty = ['invoiced_date', 'billed_date', 'closed_date'].filter(field => !t[field]);
                if (empty.length) {
                    const dates = Object.fromEntries(empty.map(field => [field, new_date]));
                    Object.assign(t, dates);
                    this.$http.patch('/task/' + t.id, dates);
                }
            });
            if (all) {
                this.date_order.close_date = new_date;
                this.save(this.date_order);
            }
        },
        getTotalHours(order) {
            var time = 0;
            if (!order.tasks) {
                return;
            }
            order.tasks.map(t => {
                t.appointments.map(d => {
                    d.clock_ins.map(si => {
                        var clock_in = dayjs(si.clock_in);
                        var clock_out = dayjs(si.clock_out);
                        time += clock_out.diff(clock_in);
                    });
                });
            });
            return Math.round(time / 36000) / 100;
        },
        filtersUpdated() {
            this.filtered_orders = this.filterColumns(this.orders);
        },
        info(item) {
            this.modalInfo.title = `Order #${item.id} - ${item.name}`
            this.modalInfo.order_id = item.id
            this.$refs['modalInfo'].show()
        },
        resetModal() {
            this.modalInfo.title = ''
            this.modalInfo.content = ''
            this.modalInfo.order_id = null
        },
        showMarkDates(order) {
            this.$refs['modalDate'].show();
            this.date_order = order;
        },
        propertyFormatter(value, key, item) {
            return item.properties.length ? item.properties[0].name : ''
        }
    }
}
</script>
<style>
.modal-date {
    width: min-content !important;
    float: right;
}
</style>