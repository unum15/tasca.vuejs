import { shallowMount } from '@vue/test-utils';
import LoginForm from '@/components/LoginForm.vue';
vi.mock('vue-axios');

describe('LoginForm.vue', () => {
  it('renders', () => {
    const wrapper = shallowMount(LoginForm, {
        global: {
            mocks: {
                $http: {
                    get: () => {
                        return Promise.resolve({
                            data: { operating_company: { name: 'Tasca' } }
                        });
                    }
                },
                $store: { dispatch: vi.fn() },
                $router: { push: vi.fn() },
            }
        }
        });
    expect(wrapper.text()).toMatch('Please Sign In');
  });
});
