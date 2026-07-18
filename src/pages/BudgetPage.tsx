import { BudgetManager } from '@/components/BudgetManager';
import { PageHeader } from '@/components/ui/responsive-layout';
import { useTranslation } from 'react-i18next';

const BudgetPage = () => {
  const { t } = useTranslation();

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t('sidebar.menu.Ngân sách IT') || "IT Budget"}
          description={t('sidebar.description.Ngân sách IT') || "Manage and track IT budgets"}
          breadcrumbs={[
            { label: t('sidebar.menu.Dashboard') || "Dashboard", href: "/" },
            { label: t('sidebar.menu.Ngân sách IT') || "Budget", href: "/budget" }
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
