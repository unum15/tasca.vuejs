<template>
  <div>
    <b-container fluid>
      <b-form-row>
        <b-col sm="2" style="text-align:right;">
          Show Closed In Last
        </b-col>
        <b-col sm="1">
          <b-form-input
            v-model="days_since_closed"
            @change="loadOrders"
            size="sm"
          >
          </b-form-input>
        </b-col>
        <b-col style="text-align:left;">
          Days
        </b-col>
      </b-form-row>
    </b-container>
    <b-tabs vertical pills v-model="current_tab" :key="orders.length">
      <b-tab
        v-for="(order, index) in orders"
        :key="index"
        :active="isActive(index)"
      >
        <template v-slot:title>
          <div style="text-align:left">
            {{ order.name !== null ? order.name : "Order New" }}
          </div>
        </template>
        <EditOrder
          :crews="crews"
          :properties="properties"
          :contacts="contacts"
          :order="order"
          :priorities="priorities"
          :types="types"
          :statuses="statuses"
          :actions="actions"
          :categories="categories"
          :labor_assignments="labor_assignments"
          :task_statuses="task_statuses"
          :task_actions="task_actions"
          :labor_types="labor_types"
          :settings="settings"
          :project_name="project_name"
          :project_close_date="project.close_date"
          :task_id="task_id"
          @remove-order="removeOrder"
          @changed-order-tab="changedOrderTab"
          @reload-orders="reloadOrders"
        >
        </EditOrder>
      </b-tab>
    </b-tabs>
    <b-button variant="secondary" @click="newOrder"
      >Add New {{ order_status_type.name }}</b-button
    >
  </div>
</template>
<script>
import dayjs from "dayjs";
import EditOrder from "./EditOrder";
import { mapState } from 'pinia';
import { useMainStore } from '@/store';
export default {
  name: "EditOrders",
  components: {
    EditOrder: EditOrder,
  },
  props: {
    crews: { required: true },
    project: { required: true },
    order_status_type: { required: true },
    types: { required: true },
    statuses: { required: true },
    actions: { required: true },
    categories: { required: true },
    priorities: { required: true },
    properties: { required: true },
    contacts: { required: true },
    labor_assignments: { required: true },
    task_statuses: { required: true },
    task_actions: { required: true },
    labor_types: { required: true },
    settings: { required: true },
    default_property_id: { required: true },
    reload_count: { default: 0 },
    order_id: { default: null },
    task_id: { default: null },
  },
  data() {
    return {
      orders: [],
      current_tab: 0,
      change_tab: false,
      days_since_closed: 400,
    };
  },
  created() {
    this.days_since_closed = this.default_closed_orders_days;
    this.loadOrders();
  },
  methods: {
    newOrder() {
      var order = {
        id: null,
        name: null,
        project_id: this.project.id,
        order_status_type_id: this.order_status_type.id,
        date: this.today,
        approval_date: this.order_status_type.id == 1 ? null : this.today,
        start_date: this.order_status_type.id < 3 ? null : this.today,
        completion_date: null,
        expiration_date: null,
        description: null,
        category_id: null,
        location: null,
        instructions: null,
        order_category_id: this.settings.default_order_category_id,
        order_priority_id: this.settings.default_order_priority_id,
        order_type_id: this.settings.default_order_type_id,
        order_status_id: this.settings.default_order_status_id,
        order_action_id: this.settings.default_order_action_id,
        properties: [{ id: this.default_property_id }],
        recurrences: 1,
        renewable: false,
        service_window: useMainStore().user.default_service_window,
        notes: null,
        tasks: [],
      };
      this.orders.push(order);
      this.change_tab = true;
    },
    removeOrder(order) {
      this.orders = this.orders.filter((o) => o.id !== order.id);
    },
    showTab(order) {
      var show = true;
      if (!this.filter.completed && order.completion_date != null) {
        show = false;
      }
      if (
        !this.filter.expired &&
        order.expiration_date != null &&
        order.expiration_date < this.today
      ) {
        show = false;
      }
      return show;
    },
    changedOrderTab(tab_index) {
      this.$emit("changed-order-tab", tab_index);
    },
    reloadOrders(order) {
      this.$emit("reload-orders", order);
    },
    loadOrders() {
      this.orders = [];
      let closed_in = "";
      if (this.days_since_closed) {
        closed_in = "&closed_in_days=" + this.days_since_closed;
      }
      this.$http
        .get(
          "/orders?project_id=" +
            this.project.id +
            "&order_status_type_id=" +
            this.order_status_type.id +
            closed_in
        )
        .then((response) => {
          this.orders = response.data;
        });
    },
    isActive(index) {
      if (this.change_tab && index == this.orders.length - 1) {
        return true;
      }
      if (this.order_id == this.orders[index].id) {
        this.$emit("set-order-tab", this.orders[index]);
        return true;
      }
      return false;
    },
  },
  computed: {
    today() {
      return dayjs().format("YYYY-MM-DD");
    },
    project_id() {
      return this.project.id;
    },
    project_name() {
      if (this.project.id !== null) {
        return this.project.name;
      }
      return null;
    },
    ...mapState(useMainStore, {
      default_closed_orders_days: (state) =>
        state.settings.default_closed_orders_days,
    }),
  },
  watch: {
    reload_count() {
      this.change_tab = true;
      this.loadOrders();
    },
  },
};
</script>
