<template>
		<div>
			<b-container fluid>
			<b-form-row>
				<b-col>
          <b-form-group  :label-cols="10" label="Show Closed Greater Than 400 Days">
            <b-form-checkbox
              v-model="filter.completed"
            >
            </b-form-checkbox>
          </b-form-group>
				</b-col>
			</b-form-row>
    </b-container>
			<b-tabs vertical pills v-model="current_tab" :key="tasks.length">
				<b-tab
					v-for="(task, index) in filtered_tasks"
					:key="index"
					:active="isActive(index)"
				>
					<template v-slot:title>
						<div class="text-start" @contextmenu="showTabContextMenu($event,task.id)">
							<span v-bind:class="{'text-danger': task.closed_date, 'billed': task.billed_date || task.completion_date}">
								{{ task.name !== null ? task.name : 'Task ' + (task.id !== null ? task.id : 'New') }}
							</span>
							<b-list-group :ref="'context-' + task.id" class="popup">
								<b-list-group-item @click="copy(task.id)">Copy</b-list-group-item>
							</b-list-group>
						</div>
					</template>
					<EditTask
						:crews="crews"
						:labor_types="labor_types"
						:labor_assignments="labor_assignments"
						:order="order"
						:project_close_date="project_close_date"
						:contacts="contacts"
						:task="task"
						:task_statuses="task_statuses"
						:task_actions="task_actions"
						@remove-task="removeTask"
					></EditTask>
				</b-tab>
			</b-tabs>
			<b-button variant="secondary" @click="newTask(null)">Add New Task</b-button>
			<b-modal size="xl" scrollable ref="modalCopyTask" title="Copy Task" @ok="modalCopyTask" ok-only>
				<EditTask
						ref="copyTaskForm"
						:autosave="false"
						:allow_delete="false"
						:crews="crews"
						:labor_types="labor_types"
						:labor_assignments="labor_assignments"
						:order="order"
						:project_close_date="project_close_date"
						:contacts="contacts"
						:task="copy_task"						
						:task_statuses="task_statuses"
						:task_actions="task_actions"
					></EditTask>
      </b-modal>
		</div>
</template>
<script>
import EditTask from './EditTask';
import moment from 'moment';
export default {
    name: 'EditTasks',
    components: {
        'EditTask': EditTask
    },
	props: {
		crews: {required: true},		
		labor_types: {required: true},
		labor_assignments: {required: true},
		order: {required: true},
		project_close_date: {default: null},
		contacts: {required: true},
		settings: {required: true},
		task_actions: {required: true},
		task_id: {default: null},
		task_statuses: {required: true},
	},
	data: function() {
		return {
			tasks: [],
			current_tab: 0,
			change_tab: false,
			filter: {
				completed: false
			},
			copy_task: {}
		}
	},
	created() {
     this.getTasks();
  },
	methods: {
		getTasks(){
			this.$http.get('/tasks?order_id=' + this.order.id).then(response => {
				this.tasks = response.data
				if(this.tasks.length == 0){
					this.newTask(this.order.name);
				}
				else{
					this.sortTasks();
				}
			});
		},
		newTask(name=null){
			var task = {
				id: null,
				order_id: this.order.id,
				labor_type_id: this.settings.default_labor_type_id,
				appointments: [ {date: null, time:null, day: null}],
				name: name,
				description: name,
				approval_date: null,
				completion_date: null,
				expiration_date: null,
				closed_date: null,
				billed_date: null,
				labor_assignment_id: this.settings['default_labor_assignment_id-labor_type_id-' + this.settings.default_labor_type_id],
				task_status_id: this.settings['default_task_status_id-labor_type_id-' + this.settings.default_labor_type_id],
				task_action_id: this.settings['default_task_action_id-labor_type_id-' + this.settings.default_labor_type_id],
				notes: null,
				task_hours: null,
				crew_hours: null
			};
			this.tasks.push(task);
			this.change_tab = true;
		},
		removeTask: function(task){
			this.tasks = this.tasks.filter(t => t.id !== task.id);
		},
		isActive(index){
      if((this.change_tab)&&(index == this.tasks.length -1)){
        return true
      }
			if(this.task_id == this.tasks[index].id){
				this.$emit('set-task-tab', this.tasks[index])
        return true;
      }
      return false
    },
		sortTasks(){
			this.tasks = this.tasks.sort((a, b) => {
				if(((a.closed_date == null) || (a.closed_date == '')) && ((b.closed_date != null) && (b.closed_date != ''))){
					return -1;
				}
				if(((a.closed_date != null) && (a.closed_date != '')) && ((b.closed_date == null) || (b.closed_date == ''))){
					return 1;
				}
				if(a.closed_date > b.closed_date){
					return 1;
				}
				if(a.closed_date < b.closed_date){
					return -1;
				}
				if((a.appointments.length == 0) && (b.appointments.length > 0)){
					return 1;
				}
				if((a.appointments.length > 0) && (b.appointments.length == 0)){
					return -1;
				}
				if((a.appointments.length == 0) && (b.appointments.length == 0)){
					return 0;
				}
				if(a.appointments[0].date > b.appointments[0].date){
					return 1;
				}
				if(a.appointments[0].date < b.appointments[0].date){
					return -1;
				}
				return 0;
			});
		},
		showTabContextMenu(event,id){
			event.preventDefault();
			if(this.$refs['context-'+id].length){
				this.$refs['context-'+id][0].$el.style.visibility = 'visible';
			}
		},
		copy(id){
			this.$refs['context-'+id][0].$el.style.visibility = 'hidden';
			// Work on a copy: changing the listed task would turn its own tab into a new task.
			let task = Object.assign({}, this.tasks.find(t => (id == t.id)));
			task.id = null;
			task.group = null;
			task.completion_date = null;
			task.invoiced_date = null;
			task.billed_date = null;
			task.closed_date = null;
			this.copy_task = task;
			this.$refs['modalCopyTask'].show();
		},
		modalCopyTask(event){
			// The copy is only created on OK; keep the dialog open until it is saved.
			event.preventDefault();
			this.$refs['copyTaskForm'].store().then(() => {
				this.$refs['modalCopyTask'].hide();
				this.getTasks();
				this.copy_task = {};
			}).catch(() => {}); // the error was already shown (backend/vue-axios)
		},
  },
	computed: {
		filtered_tasks(){
			return this.tasks.filter(task => {
				var show = true;
				if((!this.filter.completed)&&((task.closed_date != null)&&((task.closed_date != '')))&&(task.closed_date < moment().subtract(400, 'days').format('YYYY-MM-DD'))){
					show = false;
				}
				return show;
			});
		}
	}
}
</script>
<style>
	.billed {
		color: #9b59b6;
	}
	.popup {
		visibility: hidden;
		width: 160px;
		background-color: #fff;
		color: #000;
		text-align: left;
		border-radius: 6px;
		padding: 8px 0;
		position: absolute;
		z-index: 1;
		left: 50%;
		margin-left: -80px;
	}
</style>