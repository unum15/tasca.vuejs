import { shallowMount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import LoginForm from '@/components/LoginForm.vue';
vi.mock('vue-axios');
vi.mock('@/store/idb', () => ({
    default: {
        saveSettings: vi.fn().mockResolvedValue(undefined),
        saveUser: vi.fn().mockResolvedValue(undefined),
    },
}));

describe('LoginForm.vue', () => {
  it('renders', () => {
    const wrapper = shallowMount(LoginForm, {
        global: {
            plugins: [createPinia()],
            mocks: {
                $http: {
                    get: () => {
                        return Promise.resolve({
                            data: { operating_company: { name: 'Tasca' } }
                        });
                    }
                },
                $router: { push: vi.fn() },
            }
        }
        });
    expect(wrapper.text()).toMatch('Please Sign In');
  });
});
