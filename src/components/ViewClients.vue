<template>
    <div>
        <TopMenu></TopMenu>
        <head>
            Clients
        </head>
        <main>
            <b-container fluid>
                <b-row>
                    <b-col md="6" class="my-1">
                        <b-form-group label="Filter" class="mb-0">
                            <b-input-group>
                                <b-form-input
                                    v-model="filter"
                                    placeholder="Type to Search"
                                />
                                <b-input-group-append>
                                    <b-btn
                                        :disabled="!filter"
                                        @click="filter = ''"
                                        >Clear</b-btn
                                    >
                                </b-input-group-append>
                            </b-input-group>
                        </b-form-group>
                    </b-col>
                    <b-col md="6" class="my-1">
                        <b-form-group
                            label="Maximium Activity Level"
                            class="mb-0"
                        >
                            <b-input-group>
                                <b-form-select
                                    v-model="activity_level_id"
                                    :options="activity_levels"
                                    value-field="id"
                                    text-field="name"
                                    @change="refreshClients"
                                />
                            </b-input-group>
                        </b-form-group>
                    </b-col>
                </b-row>
                <b-row>
                    <b-col md="6">
                        <b-pagination
                            v-model="current_page"
                            :total-rows="total_rows"
                            :per-page="per_page"
                            align="fill"
                            size="sm"
                            class="my-0"
                        ></b-pagination>
                    </b-col>
                </b-row>
            </b-container>
            <b-table
                ref="table"
                small
                striped
                hover
                :filter="filter"
                :items="getClients"
                :fields="fields"
                :current-page="current_page"
                :per-page="per_page"
                @filtered="onFiltered"
            >
                <template v-slot:cell(name)="data">
                    <a :href="'/client/' + data.item.id"> {{ data.value }} </a>
                </template>
                <template v-slot:cell(projects)="data">
                    <a :href="'/client/' + data.item.id + '/projects'">
                        {{ data.value }}
                    </a>
                </template>
            </b-table>
        </main>
    </div>
</template>
<script>
import TopMenu from './TopMenu'
import { mapState } from 'pinia';
import { useMainStore } from '@/store';
export default {
    name: 'ViewClients',
    components: {
        TopMenu: TopMenu,
    },
    data() {
        return {
            clients: [],
            filter: null,
            activity_level_id: null,
            activity_levels: [],
            fields: [
                {
                    key: 'name',
                    label: 'Client Name',
                    sortable: true,
                },
                {
                    key: 'projects',
                    label: 'Projects',
                    sortable: false,
                },
                {
                    key: 'client_type.name',
                    label: 'Client Type',
                    sortable: true,
                },
                {
                    key: 'activity_level.name',
                    label: 'Activity Level',
                    sortable: true,
                },
                {
                    key: 'billing_contact.name',
                    label: 'Billing Contact',
                    sortable: true,
                },
                {
                    key: 'billing_property.city',
                    label: 'City',
                    sortable: false,
                },
                {
                    key: 'notes',
                    label: 'Notes',
                    sortable: false,
                },
            ],
            current_page: 1,
            per_page: 100,
            total_rows: 1,
        }
    },
    created() {
        this.$http.get('/activity_levels').then(results => {
            this.activity_levels = results.data
            this.activity_level_id = useMainStore().user.show_maximium_activity_level_id
        })
    },
    methods: {
        async getClients(ctx) {
            let uri = `/clients?includes=activityLevel,billingContact,billingProperty,clientType,contactMethod,contacts,properties,linkedProperties,contacts.phoneNumbers&current_page=${ctx.currentPage}&per_page=${ctx.perPage}`
            if (this.activity_level_id) {
                uri += `&maximium_activity_level_id=${this.activity_level_id}`
            }
            if (ctx.filter) {
                uri += `&filter=${ctx.filter}`
            }
            const results = await this.$http.get(uri)
            this.clients = results.data.data
            this.total_rows = results.data.total
            return this.clients

        },
        refreshClients() {
            // getClients is the table's items provider; let the table call it.
            if (this.$refs.table) {
                this.$refs.table.refresh()
            }
        },
        onFiltered(filteredItems) {
            this.total_rows = filteredItems.length
            this.current_page = 1
        },
    },
    computed: {
        ...mapState(useMainStore, {
            user_show_maximium_activity_level_id: state =>
                state.user.show_maximium_activity_level_id,
        }),
    },
    watch: {
        user_show_maximium_activity_level_id() {
            this.activity_level_id = this.user_show_maximium_activity_level_id
            this.refreshClients()
        },
    },
}
</script>
