<template>
    <b-card title="Appointments" class="mb-2">
        <div v-for="date in dates" :key="keyOf(date)">
            <EditAppointment
                :date="date"
                @remove-task-date="removeDate"
            >
            </EditAppointment>
        </div>
        <b-button variant="secondary" @click="newDate()">Add Appointment</b-button>
    </b-card>
</template>
<script>
import EditAppointment from './EditAppointment';
import moment from 'moment';
import { toRaw } from 'vue';
// A key for each appointment row: a new appointment has no id (and its id is set
// only on EditAppointment's copy once it is saved).
const keys = new WeakMap();
let next_key = 1;
export default {
  name: 'EditAppointments',
  components: {
    'EditAppointment': EditAppointment
  },
  props: {
    task_id: {required: true}
  },
  data() {
    return {
        dates: [],
    }
  },
  created() {
    if(this.task_id == null){
      return;
    }
    this.$http.get('/appointments?task_id=' + this.task_id).then(response => {
        if(response.data.length > 0){
          this.dates = response.data
        }
        else{
          this.newDate();
        }
    })
  },
  methods: {
    newDate: function(){
      var date = {
        id: null,
        date: null,
        task_id: this.task_id
      };
      this.dates.push(date);
    },
    keyOf(date) {
      const raw = toRaw(date);
      if (!keys.has(raw)) {
        keys.set(raw, next_key++);
      }
      return keys.get(raw);
    },
    // date is the row's own object: matching by id missed new appointments.
    removeDate (date) {
      this.dates = this.dates.filter(d => toRaw(d) !== toRaw(date));
    },
  },
  computed:{
    today() {
			return moment().format('YYYY-MM-DD');
		},
  },
  watch:{
    task_id(newv, old){
      if((newv != old) && (newv != null)){
        this.newDate();
      }
    }
  }
}

</script>