import { BudgetManager } from '@/components/BudgetManager';
import { PageHeader } from '@/components/ui/responsive-layout';

const BudgetPage = () => {
  return (
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title="Quản lý Ngân sách"
          description="Theo dõi và quản lý ngân sách mua sắm IT"
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: "Ngân sách", href: "/budget" }
          ]}
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto animate-in fade-in duration-500">
          <BudgetManager />
        </div>
      </div>
    </div>
  );
};

export default BudgetPage;
