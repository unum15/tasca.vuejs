<template>
    <div>
        <TopMenu></TopMenu>
        <h1>
            {{ asset.name }}
        </h1>
        <main>
            <b-tabs content-class="mt-3">
                <b-tab title="General" active>
                    <b-container fluid="md">
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Name" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.name"
                                        @change="save"
                                        type="text"
                                        :state="asset.name != null"
                                        required
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
                        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Category" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_category_id"
                                        @change="numberChanged"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in asset_categories"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.number+' '+option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <AssetAddNumber number_type='asset_category' numbers_type='asset_categories' @reload="reloadNumbers"/>
                            </b-col>
                        </b-form-row>
                        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Brand" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_brand_id"
                                        @change="numberChanged"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in asset_brands.filter(n => (!this.asset.asset_category_id || n.asset_category_id == this.asset.asset_category_id))"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.number+' '+option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <AssetAddNumber
                                    parent_type='asset_categories'
                                    parent_key='asset_category_id'
                                    number_type='asset_brand'
                                    numbers_type='asset_brands'
                                    :item="{asset_category_id: asset.asset_category_id }"
                                    @reload="reloadNumbers"/>
                            </b-col>
                        </b-form-row>
        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Type" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_type_id"
                                        @change="numberChanged"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in asset_types.filter(n => (!this.asset.asset_brand_id || n.asset_brand_id == this.asset.asset_brand_id))"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.number+' '+option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <AssetAddNumber
                                    parent_type='asset_brands'
                                    parent_key='asset_brand_id'
                                    number_type='asset_type'
                                    numbers_type='asset_types'
                                    :item="{asset_brand_id: asset.asset_brand_id }"
                                    @reload="reloadNumbers"/>
                            </b-col>
                        </b-form-row>
                        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Group" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_group_id"
                                        @change="numberChanged"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in asset_groups.filter(n => (!this.asset.asset_type_id || n.asset_type_id == this.asset.asset_type_id))"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.number+' '+option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <AssetAddNumber
                                    parent_type='asset_types'
                                    parent_key='asset_type_id'
                                    number_type='asset_group'
                                    numbers_type='asset_groups'
                                    :item="{asset_type_id: asset.asset_type_id }"
                                    @reload="reloadNumbers"/>
                            </b-col>
                        </b-form-row>
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Sub" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_sub_id"
                                        @change="numberChanged"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in asset_subs.filter(n => (!this.asset.asset_group_id || n.asset_group_id == this.asset.asset_group_id))"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.number+' '+option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <AssetAddNumber
                                    parent_type='asset_groups'
                                    parent_key='asset_group_id'
                                    number_type='asset_sub'
                                    numbers_type='asset_subs'
                                    :item="{asset_group_id: asset.asset_group_id }"
                                    @reload="reloadNumbers"/>
                            </b-col>
                        </b-form-row>
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Item" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.item_number"
                                        @change="save"
                                        :options="item_numbers"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="number in item_numbers"
                                            :value="number"
                                            :key="number"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Asset Number" label-cols="4" label-align="right">
                                    {{ number_string }}                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Manufacture" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.manufacture"
                                        @change="save"
                                        type="text"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
      
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Year" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.year"
                                        @change="save"
                                        type="number"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Make" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.make"
                                        @change="save"
                                        type="text"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Model" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.model"
                                        @change="save"
                                        type="text"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Trim" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.trim"
                                        @change="save"
                                        type="text"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="VIN/SN" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.vin"
                                        @change="save"
                                        type="text"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
                                              
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Purchase Date" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.purchase_date"
                                        @change="save"
                                        type="date"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Purchase Cost" label-cols="4" label-align="right">
                                    <b-form-input
                                        v-model="asset.purchase_cost"
                                        @change="save"
                                        :formatter="currencyFormatter"
                                    >
                                    </b-form-input>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Home" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.asset_home_id"
                                        @change="save"
                                        :options="homes"
                                        value-field="id"
                                        text-field="name"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in homes"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                            <b-col>
                                <img src="@/assets/add.png" v-b-tooltip.hover title="Add Home" @click.stop="showAddHome" alt="x" style="width:20px;float:left;" />
                                <b-modal ref="add-home-modal" title="Add Home" @ok="addHome">
                                    <b-container>
                                        <b-row>
                                            <b-col>
                                                <b-form-group label="Name">
                                                    <b-form-input
                                                        type="text"
                                                        v-model="new_home.name"
                                                    >
                                                    </b-form-input>
                                                </b-form-group>
                                            </b-col>
                                            <b-col>
                                                <b-form-group label="Notes">
                                                    <b-form-input
                                                        type="text"
                                                        v-model="new_home.notes"
                                                    >
                                                    </b-form-input>
                                                </b-form-group>
                                            </b-col>
                                            <b-col>
                                                <b-form-group label="Sort">
                                                    <b-form-input
                                                        type="text"
                                                        v-model="new_home.sort_order"
                                                    >
                                                    </b-form-input>
                                                </b-form-group>
                                            </b-col>
                                        </b-row>
                                    </b-container>
                                </b-modal>
                            </b-col>
                        </b-form-row>
                        
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Location" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.location"
                                        filterable
                                        allow-create
                                        default-first-option
                                        placeholder="Select Location"
                                        @change="save"
                                        clearable
                                    >
                                        <el-option
                                          v-for="location in locations"
                                          :key="location"
                                          :label="location"
                                          :value="location"
                                          >
                                        </el-option>
                                    </el-select>
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Parent Asset" label-cols="4" label-align="right">
                                    <el-select
                                        v-model="asset.parent_asset_id"
                                        @change="save"
                                        filterable
                                        clearable
                                        default-first-option
                                    >
                                        <el-option
                                            v-for="option in filtered_assets"
                                            :value="option.id"
                                            :key="option.id"
                                            :label="option.name"
                                            >
                                        </el-option>
                                    </el-select>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>

                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Select to show this asset in the following records:" label-cols="4" label-align="right" v-slot="{ ariaDescribedby }">
                                    <b-form-checkbox
                                        v-model="asset.needs_maintenances"
                                        @change="save"
                                        :aria-describedby="ariaDescribedby"
                                        inline
                                    >
                                            
                                        Maintenance
                                    </b-form-checkbox>
                                    <b-form-checkbox
                                        v-model="asset.needs_parts"
                                        @change="save"
                                        :aria-describedby="ariaDescribedby"
                                        inline
                                    >
                                        Parts
                                    </b-form-checkbox>
                                    <b-form-checkbox
                                        v-model="asset.needs_repairs"
                                        @change="save"
                                        :aria-describedby="ariaDescribedby"
                                        inline
                                    >
                                        Repairs
                                    </b-form-checkbox>
                                    <b-form-checkbox
                                        v-model="asset.needs_fuelings"
                                        @change="save"
                                        :aria-describedby="ariaDescribedby"
                                        inline
                                    >
                                        Fueling
                                    </b-form-checkbox>
                                    <b-form-checkbox
                                        v-model="asset.needs_services"
                                        @change="save"
                                        :aria-describedby="ariaDescribedby"
                                        inline
                                    >
                                            Service
                                    </b-form-checkbox>
                                  </b-form-group>
                            </b-col>
                        </b-form-row>
                        <b-form-row>
                            <b-col md="6">
                                <b-button v-b-tooltip.hover title="To add the items that come with an asset" @click="showAccessories();">Accessories</b-button>
                            </b-col>
                        </b-form-row>
                        <b-form-row>
                            <b-col md="6">
                                <b-form-group label="Notes" label-cols="4" label-align="right">
                                    <b-form-textarea
                                        v-model="asset.notes"
                                        @change="save"
                                    >
                                    </b-form-textarea>
                                
                                </b-form-group>
                            </b-col>
                        </b-form-row>
                    </b-container>
                </b-tab>
                <b-tab title="Appraisals">
                    <b-container fluid="md">
                        <b-table :items="appraisals" :fields="appraisal_fields">
                            <template v-slot:cell(date)="data">
                              <b-form-input
                                type="date"
                                @change="saveAppraisal(data.item)"
                                v-model="data.item.date"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(appraisal)="data">
                              <b-form-input
                                type="number"
                                @change="saveAppraisal(data.item)"
                                v-model="data.item.appraisal"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(delete)="data">
                              <img src="@/assets/delete.png" @click.stop="deleteAppraisal(data.item)" fluid alt="-" style="width:20px;cursor:pointer;"/>
                            </template>
                        </b-table>
                    </b-container>
                    <img src="@/assets/add.png" @click.stop="addAppraisal" fluid alt="+" style="width:20px;cursor:pointer;" />
                </b-tab>
                <b-tab title="Improvements">
                    <b-container fluid="md">
                        <b-table :items="improvements" :fields="improvement_fields">
                            <template v-slot:cell(description)="data">
                              <b-form-input
                                type="text"
                                @change="saveImprovement(data.item)"
                                v-model="data.item.description"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(details)="data">
                              <b-form-input
                                type="text"
                                @change="saveImprovement(data.item)"
                                v-model="data.item.details"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(date)="data">
                              <b-form-input
                                type="date"
                                @change="saveImprovement(data.item)"
                                v-model="data.item.date"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(cost)="data">
                              <b-form-input
                                type="number"
                                @change="saveImprovement(data.item)"
                                v-model="data.item.cost"
                              >
                              </b-form-input>
                            </template>
                            <template v-slot:cell(delete)="data">
                              <img src="@/assets/delete.png" @click.stop="deleteImprovement(data.item)" fluid alt="-" style="width:20px;cursor:pointer;"/>
                            </template>
                        </b-table>
                    </b-container>
                    <img src="@/assets/add.png" @click.stop="addImprovement" fluid alt="+" style="width:20px;cursor:pointer;" />
                </b-tab>
                <b-tab title="Pictures">
                    <div v-for="picture in pictures" :key="picture.filename">
                        <img :src="'/api/uploads/assets/pictures/' + picture.filename" style="width:600px;" :alt="picture.original_filename" />
                        {{ picture.original_filename }}
                    </div>
                    <img v-b-modal.upload-pictures src="@/assets/add.png" @click.stop="addImprovement" fluid alt="+" style="width:20px;cursor:pointer;" />
                    <b-modal id="upload-pictures" title="Upload Pictures" @ok="uploadPictures">
                        <b-form-group label="Upload Picture">
                            <b-form-file
                                v-model="new_pictures"
                                :state="Boolean(new_pictures)"
                                placeholder="Choose files or drop them here..."
                                drop-placeholder="Drop files here..."
                                multiple
                            ></b-form-file>
                        </b-form-group>
                    </b-modal>
                </b-tab>
            </b-tabs>
            
            <b-modal ref="accessories" title="Accessories" @ok="closeAccessories">
                <b-container fluid="md">
                    <b-form-row v-for="accessory in accessories" :key="accessory.id">
                        <b-col>
                            <b-form-group label="Qty">
                                <b-form-input
                                    size="4"
                                    type="number"
                                    v-model="accessory.quantity"
                                    @change="saveAccessory(accessory)"
                                >
                                </b-form-input>
                            </b-form-group>
                        </b-col>
                        <b-col cols="4">
                            <b-form-group label="Name">
                                <b-form-textarea
                                    v-model="accessory.name"
                                    @change="saveAccessory(accessory)"
                                >
                                </b-form-textarea>
                            </b-form-group>
                        </b-col>
                        <b-col cols="4">
                            <b-form-group label="Notes">
                                <b-form-textarea
                                    v-model="accessory.notes"
                                    @change="saveAccessory(accessory)"
                                    @focus="focusedAccessory"
                                >
                                </b-form-textarea>
                            </b-form-group>
                        </b-col>
                        <b-col>
                            <b-form-group label="Value">
                                $
                                <b-form-input
                                    type="text"
                                    v-model="accessory.value"
                                    style="width:90%;float:right;"
                                    @change="saveAccessory(accessory)"
                                >
                                </b-form-input>
                            </b-form-group>
                        </b-col>
                    </b-form-row>
                    <img src="@/assets/add.png" @click.stop="addAccessory" fluid alt="+" style="width:20px;cursor:pointer;" />
                </b-container>
            </b-modal>
            <b-button @click="save();resetForm();">New</b-button>
            <b-button @click="save();$router.push('/assets');">Done</b-button>
        </main>
        <b-modal
            ref="matchOrClear"
            title="Please Confirm"
            size="sm"
            button-size="sm"
            ok-variant="danger"
            ok-title="Clear"
            cancel-title="Match"
            footer-class="p-2"
            centered
            @ok="resolveMatchOrClear(true)"
            @cancel="resolveMatchOrClear(false)"
            @hidden="resolveMatchOrClear(null)"
        >
            Attempt to match or clear?
        </b-modal>
    </div>
</template>
<script>
import moment from 'moment'
import TopMenu from './TopMenu'
import AssetAddNumber from './AssetAddNumber'
export default {
    name: 'EditAsset',
    components: {
        TopMenu,
        AssetAddNumber
    },
    props: {
        asset_id: {default: null}
    },
    data () {
        return {
            asset: this.blankAsset(),
            asset_categories: [],
            asset_brands: [],
            asset_types: [],
            asset_groups: [],
            asset_subs: [],
            asset_usage_types: [],
            assets: [],
            homes: [],
            appraisals: [],
            appraisal_fields: ['date','appraisal','delete'],
            improvements: [],
            improvement_fields: ['description','details','date','cost','delete'],
            new_pictures: [],
            pictures: [],
            new_home: {},
            locations: [],
            accessories: [],
            focused_accessory: null,
            match_or_clear: null
        };
    },
    created () {
        this.$http.get('/asset_categories').then(response => {
            this.asset_categories = response.data.data;
        });
        this.$http.get('/asset_brands').then(response => {
            this.asset_brands = response.data.data;
        });
        this.$http.get('/asset_types').then(response => {
            this.asset_types = response.data.data;
        });
        this.$http.get('/asset_groups').then(response => {
            this.asset_groups = response.data.data;
        });
        this.$http.get('/asset_subs').then(response => {
            this.asset_subs = response.data.data;
        });
        this.$http.get('/asset_usage_types').then(response => {
            this.asset_usage_types = response.data.data;
        });
        this.$http.get('/asset_homes').then(response => {
            this.homes = response.data.data;
        });
        this.$http.get('/assets').then(response => {
            this.assets = response.data.data;
        });
        this.$http.get('/assets/unique/location').then(response => {
            this.locations = response.data.data;
        });
        if(this.asset_id !== null) {
            this.$http.get('/asset/' + this.asset_id).then(response => {
                this.asset = response.data.data;
            });
            this.$http.get('/asset_accessories?asset_id=' + this.asset_id).then(response => {
                this.accessories = response.data.data;
            });
            this.$http.get('/asset_appraisals?asset_id=' + this.asset_id).then(response => {
                this.appraisals = response.data.data;
            });
            this.$http.get('/asset_improvements?asset_id=' + this.asset_id).then(response => {
                this.improvements = response.data.data;
            });
            this.getPictures();
        }
    },
    methods: {
        // Like BootstrapVue's msgBoxConfirm: true (Clear), false (Match) or null (closed).
        askMatchOrClear() {
            return new Promise((resolve) => {
                this.match_or_clear = resolve;
                this.$refs.matchOrClear.show();
            });
        },
        resolveMatchOrClear(value) {
            if (this.match_or_clear) {
                this.match_or_clear(value);
                this.match_or_clear = null;
            }
        },
        // Declare the asset-number fields up front so assigning them is reactive
        // (they used to be added later and poked with this.$set).
        blankAsset() {
            return {
                id: null,
                asset_category_id: null,
                asset_brand_id: null,
                asset_type_id: null,
                asset_group_id: null,
                asset_sub_id: null,
                item_number: null,
            };
        },
        resetForm(){
            this.asset = this.blankAsset();
        },
        reloadNumbers(item){
            this.$http.get('/' + item.list).then(response => {
                this[item.list] = response.data.data;
                this.asset[item.key] = item.value;
                this.numberChanged();
            });
        },
        save() {
            if(!this.asset.name){
                return;
            }
            let asset = this.asset;
            if(asset.purchase_cost){
                asset.purchase_cost = asset.purchase_cost.replace(/[^\d.]/g,'');
            }
            if(this.asset.id === null){
                this.$http.post('/asset',asset)
                    .then((results) => {
                        this.asset.id = results.data.data.id;
                    });
            }
            else{
                this.$http.patch('/asset/' + this.asset.id, asset);
            }
        },
        saveAppraisal(appraisal) {
            if((!appraisal.date)||(!appraisal.appraisal)){
                return;
            }
            if(appraisal.id === null){
                this.$http.post('/asset_appraisal',appraisal)
                    .then((results) => {
                        appraisal.id = results.data.data.id;
                    });
            }
            else{
                this.$http.patch('/asset_appraisal/' + appraisal.id, appraisal);
            }
        },
        addAppraisal() {
            this.appraisals.push({
                id: null,
                asset_id: this.asset_id,
                date: moment().format('YYYY-MM-DD'),
                appraisal: null
            });
        },
        deleteAppraisal(appraisal) {
            this.$http.delete('/asset_appraisal/' + appraisal.id);
            this.appraisals = this.appraisals.filter(v => v.id !== appraisal.id);
        },
        saveImprovement(improvement) {
            if(!improvement.description){
                return;
            }
            if(improvement.id === null){
                this.$http.post('/asset_improvement',improvement)
                    .then((results) => {
                        improvement.id = results.data.data.id;
                    });
            }
            else{
                this.$http.patch('/asset_improvement/' + improvement.id, improvement);
            }
        },
        addImprovement() {
            this.improvements.push({
                id: null,
                asset_id: this.asset_id,
                date: null,
                description: null,
                details: null
            });
        },
        deleteImprovement(improvement) {
            this.$http.delete('/asset_improvement/' + improvement.id);
            this.improvements = this.improvements.filter(v => v.id !== improvement.id);
        },
        uploadPictures(){
            this.new_pictures.map(p => {
                let picture = new FormData();
                picture.append('picture', p);
                picture.append('asset_id', this.asset.id);
                this.$http.post('/asset_picture',picture,{headers: {'Content-Type': 'multipart/form-data'}}).then(() => {
                    this.getPictures();
                });
            });
        },
        getPictures(){
            this.$http.get('/asset_pictures?asset_id=' + this.asset_id).then(response => {
                this.pictures = response.data.data;
            });
        },
        getNumberString(numbers_type,number_key){
            if(!this.asset[number_key]){
                return '0';
            }
            let numbers = this[numbers_type].filter(x => (x.id == this.asset[number_key]));
            if(!numbers.length){
                return '0';
            }
            return numbers[0].number;
        },
        async numberChanged(){
            let number_fields = [
                {
                    key:'asset_category_id',
                    list:'asset_categories',
                    single:'asset_category'
                },
                {
                    key:'asset_brand_id',
                    list:'asset_brands',
                    single:'asset_brand'
                },
                {
                    key:'asset_type_id',
                    list:'asset_types',
                    single:'asset_type'
                },
                {
                    key:'asset_group_id',
                    list:'asset_groups',
                    single:'asset_group'
                },
                {
                    key:'asset_sub_id',
                    list:'asset_subs',
                    single:'asset_sub'
                }
            ];
            let asked=false;
            let clear=true;
            for(let x = number_fields.length-1;x>0;x--){
                if((this.asset[number_fields[x].key])&&(!this.asset[number_fields[x-1].key])){
                    let selected = this[number_fields[x].list].filter(i => (i.id == this.asset[number_fields[x].key]));
                    if(!selected.length){
                        return;
                    }
                    this.asset[number_fields[x-1].key] = selected[0][number_fields[x-1].key];
                }
            }
            for(let x = 1;x<number_fields.length;x++){
                let selected = this[number_fields[x].list].filter(i => (i.id == this.asset[number_fields[x].key]));
                if(!selected.length){
                    continue;
                }
                if(!this.asset[number_fields[x-1].key]){
                    this.asset[number_fields[x].key] = null;
                    continue;
                }
                if(this.asset[number_fields[x-1].key] != selected[0][number_fields[x-1].key]){
                    if(!asked){
                        clear = await this.askMatchOrClear();
                        asked = true;
                    }
                    if(clear){
                        this.asset[number_fields[x].key] = null;
                    }
                    else{
                        let current = this[number_fields[x].list].filter(i => (i[number_fields[x-1].key]==this.asset[number_fields[x-1].key] && i.number == selected[0].number))
                        if(current.length){
                            this.asset[number_fields[x].key] = current[0].id;
                        }
                        else{
                            let new_number = selected[0];
                            delete new_number.id;
                            new_number[number_fields[x-1].key] = this.asset[number_fields[x-1].key];
                            await this.$http.post('/' + number_fields[x].single,new_number).then((response) => {
                                this[number_fields[x].list].push(response.data.data);
                                this.asset[number_fields[x].key] = response.data.data.id;
                            });
                            await this.$http.get('/' + number_fields[x].list).then(response => {
                                this[number_fields[x].list] = response.data.data;
                            });
                        }
                    }
                }
            }
            if(clear){
                this.asset.item_number = null;
            }
            await this.$http.get('/asset/number/' + this.number_string).then(response => {
                if(response.data.data){
                    this.asset.item_number = null;
                }
                this.save();
            });
            
        },
        showAddHome() {
            this.$refs['add-home-modal'].show();
        },
        addHome(event) {
            event.preventDefault();
            if(!this.new_home.name){
                alert('Name required');
                return;
            }
            this.$http.post('/asset_home',this.new_home).then(() => {
                this.new_home = {};
                this.$refs['add-home-modal'].hide();
                this.$http.get('/asset_homes').then(response => {
                    this.homes = response.data.data;
                });     
            });
        },
        currencyFormatter(value){
            const valid_chars = /[^\d$,.]/g;
            value = value.replace(valid_chars, '');
            //const dollar_sign = /^\$?/;
            //value = value.replace(dollar_sign, '$');
            return value;
        },
        showAccessories(){
            this.$refs['accessories'].show();
            if(this.accessories.length==0){
                this.addAccessory();
            }
        },
        closeAccessories(){
            this.$refs['accessories'].hide();
        },
        addAccessory(){
            this.accessories.push({asset_id:this.asset.id,id:null,name:null,notes:null,value:null});
        },
        saveAccessory(accessory){
            if(!accessory.name){
                return;
            }
            if(accessory.id === null){
                this.$http.post('/asset_accessory',accessory)
                    .then((results) => {
                        accessory.id = results.data.data.id;
                        //setTimeout(() =>{this.focused_accessory.focus();},0);
                    });
            }
            else{
                this.$http.patch('/asset_accessory/' + accessory.id, accessory);
            }
        },
        focusedAccessory(event){
            this.focused_accessory = event.target;
        }
    },
    computed: {
        filtered_assets(){
            let assets = this.assets.filter(a => (a.id !== this.asset.id));
            if(!this.asset.asset_type_id){
                return assets;
            }
            return assets.filter(a => (a.asset_type_id === this.asset.asset_type_id));
        },
        number_string(){
            let number = '';
            number += this.getNumberString('asset_categories','asset_category_id');
            number += this.getNumberString('asset_brands','asset_brand_id');
            number += this.getNumberString('asset_types','asset_type_id');
            number += this.getNumberString('asset_groups','asset_group_id');
            number += this.getNumberString('asset_subs','asset_sub_id');
            number += this.asset.item_number ? this.asset.item_number : '0';
            return number;
        },
        item_numbers(){
            let free_numbers = [];
            let all_numbers = [];
            for(let x=0;x<10;x++){
                all_numbers.push(x + '');
            }
            for(let x=65;x<91;x++){
                all_numbers.push(String.fromCharCode(x));
            }
            all_numbers.map(x => {
                if(!this.asset.asset_sub_id || !this.assets.filter(a => (a.item_number == x && a.asset_sub_id == this.asset.asset_sub_id && a.id != this.asset.id )).length){
                    free_numbers.push(x+'');
                }
            });
            return free_numbers;
        }
    }
};
</script>

