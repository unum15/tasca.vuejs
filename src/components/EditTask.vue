<template>
  <b-container fluid-width>
    <b-row>
      <b-col>
        <b-form-group label="Labor Type">
          <b-form-radio-group
            @change="save(); change_defaults()"
            :options="labor_types"
            value-field="id"
            text-field="name"
            v-model="my_task.labor_type_id"
            :state="my_task.labor_type_id != null"
            required
          >
          </b-form-radio-group>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Contacts">
          <el-select
            v-model="task_contacts"
            multiple
            placeholder="Select task contacts"
            @change="save"
          >
            <el-option
              v-for="contact in (contacts || []).filter((c) => c.id !== null)"
              :key="contact.id"
              :label="contact.name"
              :value="contact.id"
            >
            </el-option>
          </el-select>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <b-col>
        <b-form-group label="Name">
          <b-form-input
            type="text"
            @change="name_changed(); save()"
            v-model="my_task.name"
            :state="my_task.name != null"
            required
          >
          </b-form-input>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <b-col>
        <b-form-group label="Description">
          <b-form-input
            type="text"
            @change="save"
            v-model="my_task.description"
            :state="my_task.description != null"
            required
          >
          </b-form-input>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <b-col>
        <b-form-group label="Assignment">
          <Treeselect
            :options="current_assignments"
            :normalizer="treeNormalizer"
            v-model="my_task.labor_assignment_id"
            @update:model-value="save"
          />
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Status">
          <b-form-select
            :options="current_statuses"
            @change="save"
            value-field="id"
            text-field="name"
            v-model="my_task.task_status_id"
          >
          </b-form-select>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Action">
          <b-form-select
            :options="current_actions"
            @change="save"
            value-field="id"
            text-field="name"
            v-model="my_task.task_action_id"
          >
          </b-form-select>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <b-col>
        <b-form-group label="Hold Date">
          <b-form-input
            type="date"
            @change="saveDate('hold_date', $event)"
            @blur="saveDate('hold_date', $event)"
            v-model="my_task.hold_date"
          >
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Man Hours">
          <b-form-input type="text" @change="save" v-model="my_task.task_hours">
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Crew">
          <b-form-select
            :options="crews"
            @change="save"
            value-field="id"
            text-field="name"
            v-model="my_task.crew_id"
          >
          </b-form-select>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Crew Hours">
          <b-form-input type="text" @change="save" v-model="my_task.crew_hours">
          </b-form-input>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <EditAppointments
        v-if="my_task.id"
        :task_id="my_task.id"
      ></EditAppointments>
    </b-row>
    <b-row>
      <b-col>
        <b-form-group label="Group">
          <b-form-input type="text" @change="save" v-model="my_task.group">
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Completion Date">
          <b-form-input
            type="date"
            @change="saveDate('completion_date', $event)"
            @blur="saveDate('completion_date', $event)"
            v-model="my_task.completion_date"
          >
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Invoiced Date">
          <b-form-input
            type="date"
            @change="saveDate('invoiced_date', $event)"
            @blur="saveDate('invoiced_date', $event)"
            v-model="my_task.invoiced_date"
          >
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Billed Date">
          <b-form-input
            type="date"
            @change="saveDate('billed_date', $event)"
            @blur="saveDate('billed_date', $event)"
            v-model="my_task.billed_date"
          >
          </b-form-input>
        </b-form-group>
      </b-col>
      <b-col>
        <b-form-group label="Close Date">
          <b-form-input
            type="date"
            @change="saveDate('closed_date', $event)"
            @blur="saveDate('closed_date', $event)"
            v-model="my_task.closed_date"
          >
          </b-form-input>
        </b-form-group>
      </b-col>
    </b-row>
    <b-row>
      <b-button
        v-if="allow_delete"
        variant="danger"
        size="sm"
        @click="deleteTask(task)"
        >Delete Task</b-button
      >
    </b-row>
  </b-container>
</template>
<script>
import EditAppointments from "./EditAppointments";
import Treeselect from "@zanmato/vue3-treeselect";
import "@zanmato/vue3-treeselect/dist/vue3-treeselect.min.css";
import treeNormalizer from "../common/TreeNormalizer.js";
import { linkedIds } from "../common/LinkedIds.js";
import { mapState } from 'pinia';
import { useMainStore } from '@/store';
import { toRaw } from "vue";

// Task object -> its pending POST. The tabs in EditTasks remount when a task is added,
// so a second EditTask can open the same new task before the first POST has returned.
const creating = new WeakMap();

export default {
  name: "EditTask",
  components: {
    EditAppointments,
    Treeselect,
  },
  props: {
    allow_delete: { default: true },
    // false: don't save on open or on each change; the parent calls store() (e.g. on OK)
    autosave: { default: true },
    crews: { required: true },
    labor_assignments: { required: true },
    labor_types: { required: true },
    task: { required: true },
    task_statuses: { required: true },
    task_actions: { required: true },
    project_close_date: { default: null },
    contacts: { required: true },
  },
  data: function() {
    return {
      my_task: {},
      task_contacts: [],
      saved_dates: {}, // field -> date last saved from that field (see saveDate)
      patching: Promise.resolve(), // the last PATCH sent or waiting (see store)
      patch_waiting: false,
    };
  },
  created() {
    this.my_task = this.task;
    for (const field of ["hold_date", "completion_date", "invoiced_date", "billed_date", "closed_date"]) {
      this.saved_dates[field] = this.task[field];
    }
    // Contacts come as objects from the API, but as ids once store() has run on this
    // task object (it sets my_task.contacts, and my_task is the parent's task).
    // A new task from "Add New Task" has no contacts yet.
    this.task_contacts = linkedIds(this.task.contacts);
    // Create a new task right away, but don't re-save an existing one just because it
    // was opened: that overwrote changes made elsewhere since the page loaded.
    if (this.my_task.id === null && !creating.has(toRaw(this.my_task))) {
      this.save();
    }
  },
  methods: {
    treeNormalizer,
    deleteTask() {
      this.$http.delete("/task/" + this.my_task.id);
      this.$emit("remove-task", this.my_task);
    },
    save() {
      if (this.autosave) {
        this.store();
      }
    },
    // A date input fires change on every keystroke: typing a year gave 0002, 0020,
    // 0202, 2026, and typing over a date gave '' while it was half-filled (badInput).
    // Save only a cleared field or a complete, plausible date, and only if it differs
    // from what was last saved. Also called on blur: clearing a date part by part
    // fires no change once it is fully empty. (The listeners fall through to the
    // native input, so this gets the DOM event.)
    saveDate(field, event) {
      if (event.target.validity.badInput) {
        return;
      }
      const date = this.my_task[field] || "";
      if (date !== "" && !/^(19|20)\d\d-\d\d-\d\d$/.test(date)) {
        return;
      }
      if (date === (this.saved_dates[field] || "")) {
        return;
      }
      this.saved_dates[field] = date;
      this.save();
    },
    // Create or update the task now. Returns a promise.
    store() {
      if (this.my_task.billable === null) {
        return Promise.resolve();
      }
      if (this.my_task.name === null) {
        return Promise.resolve();
      }
      this.my_task.contacts = this.task_contacts;
      const key = toRaw(this.my_task);
      if (creating.has(key)) {
        // Save again once the task exists, so this change is not lost.
        return creating.get(key).then(() => this.store());
      }
      if (this.my_task.id === null) {
        const post = this.$http.post("/task", this.my_task).then((response) => {
          this.my_task.id = response.data.data.id;
        }).finally(() => creating.delete(key));
        creating.set(key, post);
        return post;
      }
      // One PATCH at a time, each sending the task as it is when it goes out, so a
      // slower earlier save can't land after a later one and undo it. Saves asked for
      // while one is waiting to go out are covered by it.
      if (this.patch_waiting) {
        return this.patching;
      }
      this.patch_waiting = true;
      this.patching = this.patching.catch(() => {}).then(() => {
        this.patch_waiting = false;
        return this.$http.patch("/task/" + this.my_task.id, this.my_task);
      });
      return this.patching;
    },
    change_defaults() {
      this.my_task.labor_assignment_id = useMainStore().settings[
        "default_labor_assignment_id-labor_type_id-" +
          this.my_task.labor_type_id
      ];
      this.my_task.task_status_id = useMainStore().settings[
        "default_task_status_id-labor_type_id-" + this.my_task.labor_type_id
      ];
      this.my_task.task_action_id = useMainStore().settings[
        "default_task_action_id-labor_type_id-" + this.my_task.labor_type_id
      ];
    },
    name_changed() {
      if (this.my_task.description === null) {
        this.my_task.description = this.my_task.name;
      }
    },
  },
  computed: {
    current_assignments() {
      return this.labor_assignments.filter(
        (a) => a.labor_type_id == this.my_task.labor_type_id
      );
    },
    current_statuses() {
      const statuses = this.task_statuses.filter((status) => {
        for (var i = 0; i < status.labor_types.length; i++) {
          if (status.labor_types[i].id == this.my_task.labor_type_id) {
            return true;
          }
        }
        return false;
      });

      return statuses.sort((a, b) => {
                if(a.sort_order == null || a.sort_order == ""){
                return true
                }
                if(b.sort_order == null || b.sort_order == ""){
                return false
                }
                return a.sort_order > b.sort_order
            })
    },
    current_actions() {
      const actions = this.task_actions.filter((action) => {
        for (var i = 0; i < action.labor_types.length; i++) {
          if (action.labor_types[i].id == this.my_task.labor_type_id) {
            return true;
          }
        }
        return false;
      });
      return actions.sort((a, b) => {
                if(a.sort_order == null || a.sort_order == ""){
                return true
                }
                if(b.sort_order == null || b.sort_order == ""){
                return false
                }
                return a.sort_order > b.sort_order
            })
    },
    ...mapState(useMainStore, {
      settings: (state) => state.settings.backflows,
    }),
  },
  watch: {
    project_close_date(date) {
      if (!this.my_task.closed_date) {
        this.my_task.closed_date = date;
      }
    },
  },
};
</script>
