import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Content,
  type DropEvent,
  FileUpload,
  Form,
  FormGroup,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import { ExternalLinkAltIcon } from "@patternfly/react-icons";
import type React from "react";
import { useCallback, useState } from "react";
import {
  MIGRATION_ADVISOR_CONSOLE_URL,
  RED_HAT_HYBRID_CLOUD_CONSOLE_URL,
} from "../../common/components/redHatSharingLinks";
import {
  getInstalledApplianceVersion,
  guessVersionFromImageFilename,
  isValidApplianceImageFile,
} from "../../common/imageUpgradeUtils";
import { useAgentStatus } from "../../common/useAgentStatus";
import { usePostImageUpgradeMutation } from "../../store/api/lifecycleEndpoints";
import { getSdkErrorMessage } from "../../store/baseQuery";
import {
  notifyImageUpgradePendingChanged,
  writeImageUpgradePending,
} from "./imageUpgradeSession";
import { UpdatingApplianceScreen } from "./UpdatingApplianceScreen";

const UPDATE_FAILED_TITLE = "Update failed";
const UPDATE_FAILED_BODY =
  "The image could not be installed. The current agent version is still active. Choose another file and try again.";

export interface DisconnectedSoftwareUpdatesViewProps {
  initialRestartFailure?: boolean;
}

export const DisconnectedSoftwareUpdatesView: React.FC<
  DisconnectedSoftwareUpdatesViewProps
> = ({ initialRestartFailure = false }) => {
  const { agentStatus } = useAgentStatus();
  const imageUpgradeStatus = agentStatus?.imageUpgradeStatus;
  const currentVersion = getInstalledApplianceVersion(imageUpgradeStatus);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [filename, setFilename] = useState("");
  const [updateError, setUpdateError] = useState<string | null>(
    initialRestartFailure ? UPDATE_FAILED_BODY : null,
  );

  const [postImageUpgrade, { isLoading: isUploading }] =
    usePostImageUpgradeMutation();

  const handleFileChange = useCallback((_event: DropEvent, file: File) => {
    setImageFile(file);
    setFilename(file.name);
    setUpdateError(null);
  }, []);

  const handleClear = useCallback(() => {
    setImageFile(null);
    setFilename("");
    setUpdateError(null);
  }, []);

  const canSubmit =
    Boolean(imageFile) &&
    isValidApplianceImageFile(imageFile as File) &&
    !isUploading;

  const handleUpdateAppliance = async (): Promise<void> => {
    if (!imageFile || !isValidApplianceImageFile(imageFile)) {
      return;
    }
    setUpdateError(null);
    const targetVersion = guessVersionFromImageFilename(imageFile.name);
    try {
      await postImageUpgrade({ file: imageFile }).unwrap();
      writeImageUpgradePending({
        previousVersion: currentVersion === "—" ? "0.0.0" : currentVersion,
        targetVersion,
        startedAt: Date.now(),
      });
      notifyImageUpgradePendingChanged();
    } catch (err) {
      setUpdateError(getSdkErrorMessage(err, UPDATE_FAILED_BODY));
    }
  };

  if (isUploading) {
    return (
      <UpdatingApplianceScreen
        targetVersionLabel={
          guessVersionFromImageFilename(filename) ?? "the update"
        }
      />
    );
  }

  return (
    <Stack hasGutter>
      <StackItem>
        <Content component="p">
          This appliance is not sharing with Red Hat, so it cannot check for new
          versions. Check for an updated version in the{" "}
          <a
            href={RED_HAT_HYBRID_CLOUD_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Red Hat Hybrid Cloud console <ExternalLinkAltIcon />
          </a>
          . To update, download an image from the Migration Advisor console,
          then upload it here to update the running appliance.
        </Content>
      </StackItem>

      <StackItem>
        <Content component="p">
          <strong>Current appliance version:</strong> {currentVersion}
        </Content>
      </StackItem>

      <StackItem>
        <Card>
          <CardTitle>1. Download the latest image</CardTitle>
          <CardBody>
            <Content component="p">
              In the OpenShift Migration Advisor console, open{" "}
              <a
                href={MIGRATION_ADVISOR_CONSOLE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Environments <ExternalLinkAltIcon />
              </a>{" "}
              and download the latest image for your appliance.
            </Content>
          </CardBody>
        </Card>
      </StackItem>

      <StackItem>
        <Card>
          <CardTitle>2. Upload the image to update</CardTitle>
          <CardBody>
            <Stack hasGutter>
              <StackItem>
                <Content component="p">
                  Upload the image you downloaded. The appliance will shut down
                  for a few minutes while the update is in progress. Your
                  collected reports will remain intact after upgrade.
                </Content>
              </StackItem>
              <StackItem>
                <Form>
                  <FormGroup label="Image" fieldId="appliance-image-upload">
                    <FileUpload
                      id="appliance-image-upload"
                      value={imageFile ?? undefined}
                      filename={filename}
                      onFileInputChange={handleFileChange}
                      onClearClick={handleClear}
                      browseButtonText="Choose file"
                      isLoading={isUploading}
                      isDisabled={isUploading}
                      accept=".ova,.tar,.tar.gz,.tgz"
                    />
                  </FormGroup>
                </Form>
              </StackItem>
              {updateError ? (
                <StackItem>
                  <Alert variant="danger" title={UPDATE_FAILED_TITLE} isInline>
                    {updateError}
                  </Alert>
                </StackItem>
              ) : null}
              <StackItem>
                <Button
                  variant="primary"
                  isDisabled={!canSubmit}
                  onClick={() => {
                    void handleUpdateAppliance();
                  }}
                >
                  Update appliance
                </Button>
              </StackItem>
            </Stack>
          </CardBody>
        </Card>
      </StackItem>
    </Stack>
  );
};

DisconnectedSoftwareUpdatesView.displayName = "DisconnectedSoftwareUpdatesView";
