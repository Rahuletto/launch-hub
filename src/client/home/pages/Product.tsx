type ProductProps = {
  id: string;
};

export const Product = ({ id }: ProductProps) => {
  return (
    <div className="flex flex-col justify-center items-center min-h-screen gap-4">
      <h1 className="text-3xl font-bold">Product Page</h1>
      <p className="text-xl">
        Product ID: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{id}</span>
      </p>
    </div>
  );
};
