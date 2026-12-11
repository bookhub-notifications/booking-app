import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";
import { getCouponCampaigns } from "../../api/admin";

export default function AdminCouponCampaigns() {
  const [campaigns, setCampaigns] =
    useState([]);

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function loadCampaigns() {
    try {
      const data =
        await getCouponCampaigns();

      if (data.success) {
        setCampaigns(
          data.campaigns
        );
      }
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <AdminLayout>
      <h1>
        📨 Coupon Campaigns
      </h1>

      <table
        style={{
          width: "100%",
          marginTop: "20px",
          background: "#fff",
        }}
      >
        <thead>
  <tr>
    <th style={{ padding: "12px" }}>
      Coupon
    </th>

    <th style={{ padding: "12px" }}>
      Sconto
    </th>

    <th style={{ padding: "12px" }}>
      Destinatari
    </th>

    <th style={{ padding: "12px" }}>
      Data
    </th>
  </tr>
</thead>

        <tbody>
          {campaigns.map(
            (campaign) => (
              <tr key={campaign.id}>
               <td style={{ padding: "12px" }}>
  {campaign.coupon_code}
</td>

<td style={{ padding: "12px" }}>
  {campaign.discount_percent}%
</td>

<td style={{ padding: "12px" }}>
  {campaign.recipients_count}
</td>

<td style={{ padding: "12px" }}>
  {new Date(
    campaign.created_at
  ).toLocaleString("it-IT")}
</td> 
  </tr>
     )
    )}
 </tbody>
   </table>
 </AdminLayout>
  );
}