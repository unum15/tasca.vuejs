<template>
<div>
  <b-row>
    <b-col>
      <b-form-group label="Appointment Notes">
          <b-form-textarea
            ref="notes"
            type="text"
            @change="save"
            v-model="my_date.notes"
          >
          </b-form-textarea>
      </b-form-group>
    </b-col>
  </b-row>
  <b-row>
     <b-col>
        <b-form-group label="Day">
            <b-form-input
              type="text"
              @blur="save"
              v-model="my_date.day"
            >
            </b-form-input>
        </b-form-group>
    </b-col>
    <b-col>
        <b-form-group label="Date">
            <b-form-input
              type="date"
              @change="saveDate"
              @blur="saveDate"
              v-model="my_date.date"
            >
            </b-form-input>
        </b-form-group>
    </b-col>
    <b-col>
        <b-form-group label="Time">
            <b-form-input
              type="time"
              @change="save"
              v-model="my_date.time"
            >
            </b-form-input>
        </b-form-group>
    </b-col>
    <b-col>
        <b-form-group label="Sort Order">
            <b-form-input
              type="text"
              @change="save"
              v-model="my_date.sort_order"
            >
            </b-form-input>
        </b-form-group>
    </b-col>
    <b-col>
      <b-button variant="danger" size="sm" @click="deleteDate">Delete</b-button>
    </b-col>
  </b-row>
  <b-row>
    <EditClockInsModule v-if="my_date.id"
      :appointment_id="my_date.id"
    >
    </EditClockInsModule>
  </b-row>
</div>
</template>
<script>
import EditClockInsModule from './EditClockInsModule';
export default {
  name: 'EditAppointment',
  components: {
    'EditClockInsModule': EditClockInsModule
  },
  props: {
    date: {default: null}
  },
  data: function () {
    return {
        my_date: {
          id: null,
          date: null,
          time: null,
          day: null
        },
        saved_date: null, // the date last saved (see saveDate)
        saving: Promise.resolve(), // the last save sent or waiting (see save)
        save_waiting: false,
    }
  },
  created() {
    if(this.date){
      Object.assign(this.my_date, this.date);
    }
    this.saved_date = this.my_date.date;
  },
  mounted(){
    if(this.focus){
      this.focus.focus();
    }
  },
  methods: {
    deleteDate(){
      // Wait for a save in progress, so a new appointment is deleted once it exists.
      this.saving.catch(() => {}).then(() => {
        if(this.my_date.id){
          this.$http.delete('/appointment/' + this.my_date.id);
        }
      });
      this.$emit('remove-task-date', this.date);
    },
    // A date input fires change on every keystroke: typing a year gave 0002, 0020,
    // 0202, 2026. Save only a cleared field or a complete, plausible date, and only if
    // it changed. Also called on blur: clearing a date part by part fires no change
    // once it is fully empty. (The listeners fall through to the native input, so
    // this gets the DOM event.)
    saveDate(event){
      if(event.target.validity.badInput){
        return;
      }
      const date = this.my_date.date || '';
      if(date !== '' && !/^(19|20)\d\d-\d\d-\d\d$/.test(date)){
        return;
      }
      if(date === (this.saved_date || '')){
        return;
      }
      this.saved_date = date;
      this.save();
    },
    // One save at a time, each sending the appointment as it is when it goes out:
    // a save made while the first POST was still out used to POST again, creating
    // duplicate appointments. Saves asked for while one is waiting are covered by it.
    save(){
      if(this.my_date.task_id === null){
        return this.saving;
      }
      if(this.save_waiting){
        return this.saving;
      }
      this.save_waiting = true;
      this.saving = this.saving.catch(() => {}).then(() => {
        this.save_waiting = false;
        if((this.my_date.id === null)||(this.my_date.id === undefined)){
          return this.$http.post('/appointment',this.my_date)
            .then((results) => {
              this.my_date.id = results.data.data.id;
            });
        }
        return this.$http.patch('/appointment/' + this.my_date.id,this.my_date);
      });
      return this.saving;
    }
  }
}

</script>