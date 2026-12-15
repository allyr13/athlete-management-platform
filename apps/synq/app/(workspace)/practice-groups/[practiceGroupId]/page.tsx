import { notFound } from "next/navigation";

import { z } from "zod";

import {
  getSynQPracticeGroup,
} from "../../../../lib/practice-groups";

import {
  PracticeGroupDetails,
} from "../../../../components/practice-groups/practice-group-details";



type PracticeGroupPageProps = {
  params: Promise<{
    practiceGroupId: string;
  }>;
};



const practiceGroupIdSchema =
  z.string().uuid();



export default async function PracticeGroupPage({
  params,
}: PracticeGroupPageProps) {


  const {
    practiceGroupId,
  } = await params;


  const validation =
    practiceGroupIdSchema.safeParse(
      practiceGroupId
    );

  if (!validation.success) {
    notFound();
  }


  const context =
    await getSynQPracticeGroup(
      validation.data
    );


  if (!context.permissions.canView) {
    notFound();
  }


  return (
    <PracticeGroupDetails
      context={context}
    />
  );
}