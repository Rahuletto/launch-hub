import { Header } from '../components/Header';
import { WeekPicker } from '../components/WeekPicker';
import { useNavigate } from '../context/RouterContext';

export const Home = () => {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen">
      <Header navigate={navigate} />
      <WeekPicker />
      <div className="flex relative flex-col justify-center items-center px-6 py-4">
        <h1 className="text-2xl font-bold">HOME PAGE</h1>
        <div className="flex gap-4">
          <button
            className="px-4 py-2 bg-blue-500 text-white rounded cursor-pointer hover:bg-blue-600"
            onClick={() => navigate('/product/1')}
          >
            Product 1
          </button>
          <button
            className="px-4 py-2 bg-green-500 text-white rounded cursor-pointer hover:bg-green-600"
            onClick={() => navigate('/product/2')}
          >
            Product 2
          </button>
        </div>
      </div>
    </main>
  );
};
